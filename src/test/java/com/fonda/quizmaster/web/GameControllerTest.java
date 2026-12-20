package com.fonda.quizmaster.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fonda.quizmaster.game.GameRepository;
import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.MediaRole;
import com.fonda.quizmaster.quiz.MediaService;
import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.quiz.QuizRepository;
import com.fonda.quizmaster.quiz.QuizService;
import com.fonda.quizmaster.web.dto.CategoryDetail;
import com.fonda.quizmaster.web.dto.CategoryRequest;
import com.fonda.quizmaster.web.dto.MediaResponse;
import com.fonda.quizmaster.web.dto.QuestionRequest;
import com.fonda.quizmaster.web.dto.QuestionResponse;
import com.fonda.quizmaster.web.dto.QuizDetail;
import com.fonda.quizmaster.web.dto.QuizRequest;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@AutoConfigureMockMvc
class GameControllerTest {

    private static final String MASTER_IP = "127.0.0.1";
    private static final String PLAYER_IP = "192.168.1.42";

    @Autowired MockMvc mvc;
    @Autowired QuizService quizService;
    @Autowired MediaService mediaService;
    @Autowired GameRepository gameRepository;
    @Autowired QuizRepository quizRepository;

    @Value("${quizmaster.media.dir}")
    private String mediaDir;

    private final JsonMapper json = JsonMapper.builder().build();

    private static RequestPostProcessor fromIp(String ip) {
        return req -> {
            req.setRemoteAddr(ip);
            return req;
        };
    }

    @AfterEach
    void cleanUp() throws Exception {
        gameRepository.deleteAll();
        quizRepository.deleteAll();
        Path dir = Path.of(mediaDir);
        if (Files.isDirectory(dir)) {
            try (var stream = Files.list(dir)) {
                for (Path p : stream.toList()) {
                    Files.deleteIfExists(p);
                }
            }
        }
    }

    @Test
    void fullGameLifecycleAndPlayerMediaGating() throws Exception {
        QuizDetail quiz = quizService.createQuiz(
                new QuizRequest("Capitals", "World", null));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("Europe", null, QuestionKind.MULTIPLE_CHOICE, 1));
        QuestionResponse q1 = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Capital of France?",
                QuestionKind.MULTIPLE_CHOICE,
                "Paris is on the Seine.",
                List.of(new McOption("a", "Paris", true), new McOption("b", "Lyon", false)),
                2));
        QuestionResponse q2 = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Capital of Italy?",
                QuestionKind.MULTIPLE_CHOICE,
                "Rome",
                List.of(new McOption("a", "Rome", true), new McOption("b", "Milan", false)),
                1));

        byte[] qPng = new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0x01};
        byte[] aPng = new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0x02};
        MediaResponse qMedia = mediaService.upload(
                q1.id(), MediaRole.QUESTION, new MockMultipartFile("file", "q.png", "image/png", qPng));
        MediaResponse aMedia = mediaService.upload(
                q1.id(), MediaRole.ANSWER, new MockMultipartFile("file", "a.png", "image/png", aPng));

        // Create game
        String createdJson = mvc.perform(post("/api/admin/games")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"quizId\":" + quiz.id() + ",\"mode\":\"TEAMS\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.phase").value("LOBBY"))
                .andExpect(jsonPath("$.questionCount").value(2))
                .andExpect(jsonPath("$.seq").value(1))
                .andReturn().getResponse().getContentAsString();
        long gameId = json.readTree(createdJson).get("id").asLong();

        // Add two teams, then remove one in LOBBY
        String withAlpha = mvc.perform(post("/api/admin/games/{id}/teams", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"name\":\"Alpha\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.teams.length()").value(1))
                .andReturn().getResponse().getContentAsString();
        long alphaId = json.readTree(withAlpha).get("teams").get(0).get("id").asLong();

        String withBeta = mvc.perform(post("/api/admin/games/{id}/teams", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"name\":\"Beta\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.teams.length()").value(2))
                .andReturn().getResponse().getContentAsString();
        long betaId = json.readTree(withBeta).get("teams").get(1).get("id").asLong();

        mvc.perform(delete("/api/admin/games/{id}/teams/{teamId}", gameId, betaId)
                        .with(fromIp(MASTER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teams.length()").value(1))
                .andExpect(jsonPath("$.teams[0].name").value("Alpha"));

        // Public game list shows active game; media is blocked in LOBBY
        mvc.perform(get("/api/games").with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(gameId))
                .andExpect(jsonPath("$[0].teamCount").value(1));

        mvc.perform(get("/api/games/{id}/media/{mediaId}", gameId, qMedia.id()).with(fromIp(PLAYER_IP)))
                .andExpect(status().isForbidden());

        // Start game -> BOARD (no question text or answers leaked)
        String boardJson = mvc.perform(post("/api/admin/games/{id}/start", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("BOARD"))
                .andExpect(jsonPath("$.playedCount").value(0))
                .andExpect(jsonPath("$.board.length()").value(1))
                .andExpect(jsonPath("$.board[0].tiles.length()").value(2))
                .andExpect(jsonPath("$.board[0].tiles[0].played").value(false))
                .andReturn().getResponse().getContentAsString();
        assertThat(boardJson).doesNotContain("Capital of France").doesNotContain("Seine");

        // Select q1 -> QUESTION_OPEN
        mvc.perform(post("/api/admin/games/{id}/select", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionId\":" + q1.id() + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("QUESTION_OPEN"))
                .andExpect(jsonPath("$.currentQuestionId").value(q1.id()))
                .andExpect(jsonPath("$.playedCount").value(0))
                .andExpect(jsonPath("$.currentCategoryName").value("Europe"))
                .andExpect(jsonPath("$.board[0].tiles[0].opened").value(true))
                .andExpect(jsonPath("$.board[0].tiles[0].played").value(false))
                .andExpect(jsonPath("$.currentQuestion.explanation").value("Paris is on the Seine."))
                .andExpect(jsonPath("$.currentQuestion.media.length()").value(2));

        // Player snapshot must hide correct flags, explanation, and ANSWER media
        String openPlayerJson = mvc.perform(get("/api/games/{id}", gameId).with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("QUESTION_OPEN"))
                .andExpect(jsonPath("$.currentQuestion.media.length()").value(1))
                .andExpect(jsonPath("$.currentQuestion.media[0].url")
                        .value("/api/games/" + gameId + "/media/" + qMedia.id()))
                .andReturn().getResponse().getContentAsString();
        assertThat(openPlayerJson).doesNotContain("correct");
        assertThat(openPlayerJson).doesNotContain("Seine");
        JsonNode openPlayerTree = json.readTree(openPlayerJson);
        assertThat(openPlayerTree.path("currentQuestion").path("explanation").isNull()).isTrue();

        // Master snapshot exposes everything
        mvc.perform(get("/api/admin/games/{id}", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentQuestion.data.options[0].correct").value(true))
                .andExpect(jsonPath("$.currentQuestion.media[0].url").value("/media/" + qMedia.id()));

        // Player media gating: QUESTION media -> 200, ANSWER media -> 403
        mvc.perform(get("/api/games/{id}/media/{mediaId}", gameId, qMedia.id()).with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().bytes(qPng));

        mvc.perform(get("/api/games/{id}/media/{mediaId}", gameId, aMedia.id()).with(fromIp(PLAYER_IP)))
                .andExpect(status().isForbidden());

        // Lock -> ANSWER media still 403
        mvc.perform(post("/api/admin/games/{id}/lock", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("LOCKED"));

        mvc.perform(get("/api/games/{id}/media/{mediaId}", gameId, aMedia.id()).with(fromIp(PLAYER_IP)))
                .andExpect(status().isForbidden());

        // Reveal -> player view + ANSWER media now allowed; auto-awards question points to active team
        mvc.perform(post("/api/admin/games/{id}/reveal", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("REVEAL"))
                .andExpect(jsonPath("$.playedCount").value(1))
                .andExpect(jsonPath("$.teams[0].score").value(2))
                .andExpect(jsonPath("$.board[0].tiles[0].played").value(true))
                .andExpect(jsonPath("$.board[0].tiles[0].revealed").value(true));

        mvc.perform(get("/api/games/{id}", gameId).with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentQuestion.explanation").value("Paris is on the Seine."))
                .andExpect(jsonPath("$.currentQuestion.data.options[0].correct").value(true))
                .andExpect(jsonPath("$.currentQuestion.media.length()").value(2));

        mvc.perform(get("/api/games/{id}/media/{mediaId}", gameId, aMedia.id()).with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(content().bytes(aPng));

        // Score adjustment on top of auto-award
        mvc.perform(post("/api/admin/games/{id}/score", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"teamId\":" + alphaId + ",\"delta\":2,\"reason\":\"bonus\",\"questionId\":"
                                + q1.id() + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teams[0].score").value(4));

        // Return to board, select q2, then finish
        mvc.perform(post("/api/admin/games/{id}/board", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("BOARD"))
                .andExpect(jsonPath("$.playedCount").value(1))
                .andExpect(jsonPath("$.board[0].tiles[0].played").value(true))
                .andExpect(jsonPath("$.board[0].tiles[1].played").value(false));

        mvc.perform(post("/api/admin/games/{id}/select", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionId\":" + q2.id() + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("QUESTION_OPEN"))
                .andExpect(jsonPath("$.currentQuestionId").value(q2.id()))
                .andExpect(jsonPath("$.playedCount").value(1))
                .andExpect(jsonPath("$.board[0].tiles[1].opened").value(true));

        mvc.perform(post("/api/admin/games/{id}/finish", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("FINISHED"));

        mvc.perform(get("/api/games").with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void enforcesAdminGuardValidationAndNotFound() throws Exception {
        // Non-loopback blocked on /api/admin/games/**
        mvc.perform(post("/api/admin/games")
                        .with(fromIp(PLAYER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"quizId\":1,\"mode\":\"TEAMS\"}"))
                .andExpect(status().isForbidden());

        mvc.perform(get("/api/admin/games/1").with(fromIp(PLAYER_IP)))
                .andExpect(status().isForbidden());

        // Validation errors -> 400 validation_failed
        mvc.perform(post("/api/admin/games")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"quizId\":1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation_failed"));

        mvc.perform(post("/api/admin/games/1/teams")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"name\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation_failed"));

        mvc.perform(post("/api/admin/games/1/score")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"teamId\":1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation_failed"));

        mvc.perform(post("/api/admin/games/1/select")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation_failed"));

        // Unknown game -> 404
        mvc.perform(get("/api/games/99999").with(fromIp(PLAYER_IP)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_found"));

        mvc.perform(get("/api/games/99999/media/1").with(fromIp(PLAYER_IP)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_found"));
    }

    @Test
    void returnToBoardRecordsWrongTryAndLocksTileWhenMaxTriesReached() throws Exception {
        QuizDetail quiz = quizService.createQuiz(new QuizRequest(
                "Limited", null, new com.fonda.quizmaster.quiz.QuizSettings(List.of(100), 1, null)));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("Cat", null, QuestionKind.MULTIPLE_CHOICE, 100));
        QuestionResponse q1 = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Hard?", QuestionKind.MULTIPLE_CHOICE, null,
                List.of(new McOption("a", "Yes", true)), 100));

        long gameId = json.readTree(mvc.perform(post("/api/admin/games")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"quizId\":" + quiz.id() + ",\"mode\":\"TEAMS\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(post("/api/admin/games/{id}/start", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk());
        mvc.perform(post("/api/admin/games/{id}/select", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionId\":" + q1.id() + "}"))
                .andExpect(status().isOk());

        mvc.perform(post("/api/admin/games/{id}/board", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"recordTry\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("BOARD"))
                .andExpect(jsonPath("$.playedCount").value(1))
                .andExpect(jsonPath("$.board[0].tiles[0].tries").value(1))
                .andExpect(jsonPath("$.board[0].tiles[0].maxTries").value(1))
                .andExpect(jsonPath("$.board[0].tiles[0].played").value(true))
                .andExpect(jsonPath("$.board[0].tiles[0].revealed").value(false));

        mvc.perform(post("/api/admin/games/{id}/select", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionId\":" + q1.id() + "}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void playerQuestionEndpointGatesUnopenedAndRevealedContent() throws Exception {
        QuizDetail quiz = quizService.createQuiz(new QuizRequest(
                "Detail Quiz", null, new com.fonda.quizmaster.quiz.QuizSettings(List.of(100), 2, null)));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("Europe", null, QuestionKind.MULTIPLE_CHOICE, 100));
        QuestionResponse q1 = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Capital of France?", QuestionKind.MULTIPLE_CHOICE, "Seine river",
                List.of(new McOption("a", "Paris", true), new McOption("b", "Lyon", false)), 100));

        long gameId = json.readTree(mvc.perform(post("/api/admin/games")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"quizId\":" + quiz.id() + ",\"mode\":\"TEAMS\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(post("/api/admin/games/{id}/start", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk());

        // Unopened -> 403, unknown -> 404
        mvc.perform(get("/api/games/{id}/questions/{qid}", gameId, q1.id()).with(fromIp(PLAYER_IP)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("forbidden"));
        mvc.perform(get("/api/games/{id}/questions/99999", gameId).with(fromIp(PLAYER_IP)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_found"));

        // Open and return with a wrong try -> 200 without answer/explanation
        mvc.perform(post("/api/admin/games/{id}/select", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionId\":" + q1.id() + "}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/admin/games/{id}/board", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"recordTry\":true}"))
                .andExpect(status().isOk());

        String unrevealedJson = mvc.perform(get("/api/games/{id}/questions/{qid}", gameId, q1.id())
                        .with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categoryName").value("Europe"))
                .andExpect(jsonPath("$.revealed").value(false))
                .andExpect(jsonPath("$.exhausted").value(false))
                .andExpect(jsonPath("$.tries").value(1))
                .andExpect(jsonPath("$.maxTries").value(2))
                .andExpect(jsonPath("$.question.text").value("Capital of France?"))
                .andReturn().getResponse().getContentAsString();
        assertThat(unrevealedJson).doesNotContain("correct").doesNotContain("Seine");

        // Re-open, reveal, return to board -> 200 with answer & explanation
        mvc.perform(post("/api/admin/games/{id}/select", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionId\":" + q1.id() + "}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/admin/games/{id}/reveal", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk());
        mvc.perform(post("/api/admin/games/{id}/board", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk());

        mvc.perform(get("/api/games/{id}/questions/{qid}", gameId, q1.id()).with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.revealed").value(true))
                .andExpect(jsonPath("$.question.explanation").value("Seine river"))
                .andExpect(jsonPath("$.question.data.options[0].correct").value(true));
    }

    @Test
    void masterQuestionsEndpointReturnsAllMasterViewsAndBlocksPlayers() throws Exception {
        QuizDetail quiz = quizService.createQuiz(new QuizRequest(
                "Master Preview Quiz", null, new com.fonda.quizmaster.quiz.QuizSettings(List.of(100, 200))));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("Geography", null, QuestionKind.MULTIPLE_CHOICE, 100));
        QuestionResponse q1 = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Capital of Italy?", QuestionKind.MULTIPLE_CHOICE, "Tiber river",
                List.of(new McOption("a", "Rome", true), new McOption("b", "Milan", false)), 100));
        QuestionResponse q2 = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Capital of Japan?", QuestionKind.OPEN, "Honshu island", List.of(), 200));

        long gameId = json.readTree(mvc.perform(post("/api/admin/games")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"quizId\":" + quiz.id() + ",\"mode\":\"TEAMS\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(get("/api/admin/games/{id}/questions", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(q1.id()))
                .andExpect(jsonPath("$[0].text").value("Capital of Italy?"))
                .andExpect(jsonPath("$[0].explanation").value("Tiber river"))
                .andExpect(jsonPath("$[0].data.options[0].correct").value(true))
                .andExpect(jsonPath("$[1].id").value(q2.id()))
                .andExpect(jsonPath("$[1].explanation").value("Honshu island"));

        mvc.perform(get("/api/admin/games/{id}/questions", gameId).with(fromIp(PLAYER_IP)))
                .andExpect(status().isForbidden());

        mvc.perform(get("/api/admin/games/99999/questions").with(fromIp(MASTER_IP)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_found"));
    }

    @Test
    void reorderTeamsAndSetTurnEndpointsRespectRoleGuardAndState() throws Exception {
        QuizDetail quiz = quizService.createQuiz(new QuizRequest("Turn Quiz", null, null));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("General", null, QuestionKind.MULTIPLE_CHOICE, 10));
        quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Q1?", QuestionKind.MULTIPLE_CHOICE, null,
                List.of(new McOption("a", "Yes", true)), 10));

        long gameId = json.readTree(mvc.perform(post("/api/admin/games")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"quizId\":" + quiz.id() + ",\"mode\":\"TEAMS\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long t1 = json.readTree(mvc.perform(post("/api/admin/games/{id}/teams", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"name\":\"Alpha\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("teams").get(0).get("id").asLong();

        long t2 = json.readTree(mvc.perform(post("/api/admin/games/{id}/teams", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"name\":\"Beta\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("teams").get(1).get("id").asLong();

        // Players blocked on both endpoints
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/admin/games/{id}/teams/order", gameId)
                        .with(fromIp(PLAYER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"teamIds\":[" + t2 + "," + t1 + "]}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/games/{id}/turn", gameId)
                        .with(fromIp(PLAYER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"teamId\":" + t1 + "}"))
                .andExpect(status().isForbidden());

        // Master reorders teams in LOBBY
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/admin/games/{id}/teams/order", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"teamIds\":[" + t2 + "," + t1 + "]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teams[0].id").value(t2))
                .andExpect(jsonPath("$.teams[1].id").value(t1));

        // Start game -> Beta (first in reordered list) is active
        mvc.perform(post("/api/admin/games/{id}/start", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentTeamId").value(t2));

        // Player snapshot also exposes currentTeamId
        mvc.perform(get("/api/games/{id}", gameId).with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentTeamId").value(t2));

        // Master overrides active turn to Alpha
        mvc.perform(post("/api/admin/games/{id}/turn", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"teamId\":" + t1 + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentTeamId").value(t1));

        // Invalid reorder after start -> 400
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/admin/games/{id}/teams/order", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"teamIds\":[" + t1 + "," + t2 + "]}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void managesTeamColorsAndExposesQuestionHistoryToPlayers() throws Exception {
        QuizDetail quiz = quizService.createQuiz(new QuizRequest("Colors Quiz", null, null));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("General", null, QuestionKind.MULTIPLE_CHOICE, 100));
        QuestionResponse q1 = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Q1?",
                QuestionKind.MULTIPLE_CHOICE,
                null,
                List.of(new McOption("a", "Yes", true), new McOption("b", "No", false)),
                100));

        long gameId = json.readTree(mvc.perform(post("/api/admin/games")
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"quizId\":" + quiz.id() + ",\"mode\":\"TEAMS\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        // Auto-assigned color RED for first team
        String alphaResp = mvc.perform(post("/api/admin/games/{id}/teams", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"name\":\"Alpha\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.teams[0].color").value("RED"))
                .andReturn().getResponse().getContentAsString();
        long t1 = json.readTree(alphaResp).get("teams").get(0).get("id").asLong();

        // Explicit color GREEN for second team
        String betaResp = mvc.perform(post("/api/admin/games/{id}/teams", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"name\":\"Beta\",\"color\":\"GREEN\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.teams[1].color").value("GREEN"))
                .andReturn().getResponse().getContentAsString();
        long t2 = json.readTree(betaResp).get("teams").get(1).get("id").asLong();

        // Player blocked from changing color
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/admin/games/{id}/teams/{teamId}/color", gameId, t1)
                        .with(fromIp(PLAYER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"color\":\"BLUE\"}"))
                .andExpect(status().isForbidden());

        // Master changes Alpha's color to BLUE
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .put("/api/admin/games/{id}/teams/{teamId}/color", gameId, t1)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"color\":\"BLUE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teams[0].color").value("BLUE"));

        // Start -> Alpha misses -> Beta solves
        mvc.perform(post("/api/admin/games/{id}/start", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk());
        mvc.perform(post("/api/admin/games/{id}/select", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionId\":" + q1.id() + "}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/admin/games/{id}/board", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"recordTry\":true}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/admin/games/{id}/select", gameId)
                        .with(fromIp(MASTER_IP))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionId\":" + q1.id() + "}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/admin/games/{id}/reveal", gameId).with(fromIp(MASTER_IP)))
                .andExpect(status().isOk());

        // Player snapshot exposes team colors, solvedByTeamId, and attempts
        mvc.perform(get("/api/games/{id}", gameId).with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teams[0].color").value("BLUE"))
                .andExpect(jsonPath("$.teams[1].color").value("GREEN"))
                .andExpect(jsonPath("$.board[0].tiles[0].solvedByTeamId").value(t2))
                .andExpect(jsonPath("$.board[0].tiles[0].attempts.length()").value(2))
                .andExpect(jsonPath("$.board[0].tiles[0].attempts[0].teamId").value(t1))
                .andExpect(jsonPath("$.board[0].tiles[0].attempts[0].correct").value(false))
                .andExpect(jsonPath("$.board[0].tiles[0].attempts[1].teamId").value(t2))
                .andExpect(jsonPath("$.board[0].tiles[0].attempts[1].correct").value(true));

        // Player question detail exposes attempts too
        mvc.perform(get("/api/games/{id}/questions/{qid}", gameId, q1.id()).with(fromIp(PLAYER_IP)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attempts.length()").value(2))
                .andExpect(jsonPath("$.attempts[0].teamId").value(t1))
                .andExpect(jsonPath("$.attempts[0].correct").value(false))
                .andExpect(jsonPath("$.attempts[1].teamId").value(t2))
                .andExpect(jsonPath("$.attempts[1].correct").value(true));
    }
}
