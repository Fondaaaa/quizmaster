package com.fonda.quizmaster.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fonda.quizmaster.game.GameMode;
import com.fonda.quizmaster.game.GameRepository;
import com.fonda.quizmaster.game.GameService;
import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.quiz.QuizRepository;
import com.fonda.quizmaster.quiz.QuizService;
import com.fonda.quizmaster.security.Role;
import com.fonda.quizmaster.web.dto.CategoryDetail;
import com.fonda.quizmaster.web.dto.CategoryRequest;
import com.fonda.quizmaster.web.dto.GameSnapshot;
import com.fonda.quizmaster.web.dto.QuestionRequest;
import com.fonda.quizmaster.web.dto.QuestionResponse;
import com.fonda.quizmaster.web.dto.QuizDetail;
import com.fonda.quizmaster.web.dto.QuizRequest;
import java.lang.reflect.Type;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.converter.SimpleMessageConverter;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.util.MimeTypeUtils;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class GameWebSocketTest {

    @LocalServerPort
    private int port;

    @Autowired WebSocketConfig webSocketConfig;
    @Autowired QuizService quizService;
    @Autowired GameService gameService;
    @Autowired GameRepository gameRepository;
    @Autowired QuizRepository quizRepository;

    private final JsonMapper json = JsonMapper.builder().build();

    @AfterEach
    void cleanUp() {
        gameRepository.deleteAll();
        quizRepository.deleteAll();
    }

    @Test
    void channelGuardBlocksPlayersFromMasterTopicAndCommands() {
        ChannelInterceptor guard = webSocketConfig.roleChannelInterceptor();

        // Player allowed on player topic
        Message<byte[]> playerSub = stompMessage(StompCommand.SUBSCRIBE, "/topic/games/1/player", Role.PLAYER);
        assertThat(guard.preSend(playerSub, null)).isSameAs(playerSub);

        // Player blocked on master topic
        Message<byte[]> playerMasterSub = stompMessage(StompCommand.SUBSCRIBE, "/topic/games/1/master", Role.PLAYER);
        assertThatThrownBy(() -> guard.preSend(playerMasterSub, null))
                .isInstanceOf(MessageDeliveryException.class);

        // Player blocked on master command
        Message<byte[]> playerMasterSend = stompMessage(StompCommand.SEND, "/app/master/games/1/start", Role.PLAYER);
        assertThatThrownBy(() -> guard.preSend(playerMasterSend, null))
                .isInstanceOf(MessageDeliveryException.class);

        // Missing role attribute also treated as non-master
        Message<byte[]> missingRoleSub = stompMessage(StompCommand.SUBSCRIBE, "/topic/games/1/master", null);
        assertThatThrownBy(() -> guard.preSend(missingRoleSub, null))
                .isInstanceOf(MessageDeliveryException.class);

        // Master allowed on master topic and commands
        Message<byte[]> masterSub = stompMessage(StompCommand.SUBSCRIBE, "/topic/games/1/master", Role.MASTER);
        Message<byte[]> masterSend = stompMessage(StompCommand.SEND, "/app/master/games/1/start", Role.MASTER);
        assertThat(guard.preSend(masterSub, null)).isSameAs(masterSub);
        assertThat(guard.preSend(masterSend, null)).isSameAs(masterSend);
    }

    @Test
    void broadcastsSeparatePlayerAndMasterSnapshotsOnStompCommands() throws Exception {
        QuizDetail quiz = quizService.createQuiz(
                new QuizRequest("Capitals", null, null));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("Europe", null, QuestionKind.MULTIPLE_CHOICE, 1));
        QuestionResponse q1 = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Capital of France?",
                QuestionKind.MULTIPLE_CHOICE,
                "Paris is on the Seine.",
                List.of(new McOption("a", "Paris", true), new McOption("b", "Lyon", false)),
                2));
        GameSnapshot created = gameService.createGame(quiz.id(), GameMode.TEAMS);
        long gameId = created.id();

        WebSocketStompClient client = new WebSocketStompClient(new StandardWebSocketClient());
        client.setMessageConverter(new SimpleMessageConverter());

        BlockingQueue<Throwable> errors = new LinkedBlockingQueue<>();
        StompSession session = client
                .connectAsync("ws://127.0.0.1:" + port + "/ws", new StompSessionHandlerAdapter() {
                    @Override
                    public void handleException(
                            StompSession s, StompCommand c, StompHeaders h, byte[] p, Throwable ex) {
                        errors.add(ex);
                    }

                    @Override
                    public void handleTransportError(StompSession s, Throwable ex) {
                        errors.add(ex);
                    }
                })
                .get(5, TimeUnit.SECONDS);

        try {
            BlockingQueue<String> playerMessages = new LinkedBlockingQueue<>();
            BlockingQueue<String> masterMessages = new LinkedBlockingQueue<>();

            session.subscribe("/topic/games/" + gameId + "/player", captureInto(playerMessages));
            session.subscribe("/topic/games/" + gameId + "/master", captureInto(masterMessages));
            // Give the simple broker a brief moment to register subscriptions
            Thread.sleep(150);

            session.send("/app/master/games/" + gameId + "/start", new byte[0]);

            String playerBoard = playerMessages.poll(5, TimeUnit.SECONDS);
            String masterBoard = masterMessages.poll(5, TimeUnit.SECONDS);

            assertThat(errors).isEmpty();
            assertThat(playerBoard).as("phase=" + gameService.getPlayerSnapshot(gameId).phase()).isNotNull();
            assertThat(masterBoard).isNotNull();
            assertThat(playerBoard).doesNotContain("correct").doesNotContain("Seine");
            assertThat(json.readTree(playerBoard).get("phase").asString()).isEqualTo("BOARD");
            assertThat(json.readTree(playerBoard).get("seq").asInt()).isEqualTo(2);

            StompHeaders selectHeaders = new StompHeaders();
            selectHeaders.setDestination("/app/master/games/" + gameId + "/select");
            selectHeaders.setContentType(MimeTypeUtils.APPLICATION_JSON);
            session.send(selectHeaders, ("{\"questionId\":" + q1.id() + "}").getBytes(StandardCharsets.UTF_8));

            String playerOpen = playerMessages.poll(5, TimeUnit.SECONDS);
            String masterOpen = masterMessages.poll(5, TimeUnit.SECONDS);

            assertThat(errors).isEmpty();
            assertThat(playerOpen).isNotNull();
            assertThat(masterOpen).isNotNull();
            assertThat(playerOpen).doesNotContain("correct").doesNotContain("Seine");

            JsonNode playerOpenJson = json.readTree(playerOpen);
            JsonNode masterOpenJson = json.readTree(masterOpen);
            assertThat(playerOpenJson.get("phase").asString()).isEqualTo("QUESTION_OPEN");
            assertThat(playerOpenJson.get("seq").asInt()).isEqualTo(3);
            assertThat(masterOpenJson.get("phase").asString()).isEqualTo("QUESTION_OPEN");
            assertThat(masterOpenJson.path("currentQuestion").path("explanation").asString())
                    .isEqualTo("Paris is on the Seine.");
            assertThat(masterOpenJson.path("currentQuestion").path("data").path("options").get(0)
                    .get("correct").asBoolean()).isTrue();

            session.send("/app/master/games/" + gameId + "/reveal", new byte[0]);

            String playerReveal = playerMessages.poll(5, TimeUnit.SECONDS);
            masterMessages.poll(5, TimeUnit.SECONDS);
            assertThat(playerReveal).isNotNull();
            JsonNode playerRevealJson = json.readTree(playerReveal);
            assertThat(playerRevealJson.get("phase").asString()).isEqualTo("REVEAL");
            assertThat(playerRevealJson.get("seq").asInt()).isEqualTo(4);
            assertThat(playerRevealJson.path("currentQuestion").path("explanation").asString())
                    .isEqualTo("Paris is on the Seine.");
            assertThat(playerRevealJson.path("currentQuestion").path("data").path("options").get(0)
                    .get("correct").asBoolean()).isTrue();

            session.send("/app/master/games/" + gameId + "/board", new byte[0]);

            String playerBackToBoard = playerMessages.poll(5, TimeUnit.SECONDS);
            masterMessages.poll(5, TimeUnit.SECONDS);
            assertThat(playerBackToBoard).isNotNull();
            JsonNode playerBackJson = json.readTree(playerBackToBoard);
            assertThat(playerBackJson.get("phase").asString()).isEqualTo("BOARD");
            assertThat(playerBackJson.get("seq").asInt()).isEqualTo(5);
            assertThat(playerBackJson.get("playedCount").asInt()).isEqualTo(1);
            assertThat(playerBackJson.get("currentQuestion").isNull()).isTrue();

            // Add two teams and override active turn over STOMP
            GameSnapshot withAlpha = gameService.addTeam(gameId, "Alpha");
            long alphaId = withAlpha.teams().get(0).id();
            playerMessages.poll(5, TimeUnit.SECONDS);
            masterMessages.poll(5, TimeUnit.SECONDS);

            GameSnapshot withBeta = gameService.addTeam(gameId, "Beta");
            long betaId = withBeta.teams().get(1).id();
            playerMessages.poll(5, TimeUnit.SECONDS);
            masterMessages.poll(5, TimeUnit.SECONDS);

            StompHeaders turnHeaders = new StompHeaders();
            turnHeaders.setDestination("/app/master/games/" + gameId + "/turn");
            turnHeaders.setContentType(MimeTypeUtils.APPLICATION_JSON);
            session.send(turnHeaders, ("{\"teamId\":" + betaId + "}").getBytes(StandardCharsets.UTF_8));

            String playerTurn = playerMessages.poll(5, TimeUnit.SECONDS);
            String masterTurn = masterMessages.poll(5, TimeUnit.SECONDS);
            assertThat(errors).isEmpty();
            assertThat(playerTurn).isNotNull();
            assertThat(masterTurn).isNotNull();
            assertThat(json.readTree(playerTurn).get("currentTeamId").asLong()).isEqualTo(betaId);
            assertThat(json.readTree(masterTurn).get("currentTeamId").asLong()).isEqualTo(betaId);
            assertThat(alphaId).isNotEqualTo(betaId);
        } finally {
            session.disconnect();
            client.stop();
        }
    }

    private static StompFrameHandler captureInto(BlockingQueue<String> queue) {
        return new StompFrameHandler() {
            @Override
            public Type getPayloadType(StompHeaders headers) {
                return byte[].class;
            }

            @Override
            public void handleFrame(StompHeaders headers, Object payload) {
                queue.add(new String((byte[]) payload, StandardCharsets.UTF_8));
            }
        };
    }

    private static Message<byte[]> stompMessage(StompCommand command, String destination, Role role) {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(command);
        accessor.setDestination(destination);
        if (role != null) {
            accessor.setSessionAttributes(Map.of(WebSocketConfig.SESSION_ROLE_ATTR, role));
        }
        return MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders());
    }
}
