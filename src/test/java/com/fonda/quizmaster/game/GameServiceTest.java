package com.fonda.quizmaster.game;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fonda.quizmaster.quiz.Category;
import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.Media;
import com.fonda.quizmaster.quiz.MediaKind;
import com.fonda.quizmaster.quiz.MediaRole;
import com.fonda.quizmaster.quiz.Question;
import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.quiz.Quiz;
import com.fonda.quizmaster.quiz.QuizRepository;
import com.fonda.quizmaster.types.MultipleChoiceType;
import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.NotFoundException;
import com.fonda.quizmaster.web.dto.GameSnapshot;
import jakarta.persistence.EntityManager;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class GameServiceTest {

    @Autowired GameService gameService;
    @Autowired QuizRepository quizzes;
    @Autowired GameRepository games;
    @Autowired EntityManager em;

    private Quiz saveQuizWithTwoMcQuestions() {
        Quiz quiz = new Quiz("Trivia", "General knowledge");
        Category category = new Category("General", null, QuestionKind.MULTIPLE_CHOICE, 1);
        category.setPosition(0);

        Question q1 = new Question("Capital of France?", null,
                List.of(new McOption("a", "Paris", true), new McOption("b", "Lyon", false)));
        q1.setPosition(0);
        q1.setPoints(2);
        q1.setExplanation("Paris since 987");
        q1.addMedia(new Media(MediaKind.IMAGE, MediaRole.QUESTION, "q1.png"));
        q1.addMedia(new Media(MediaKind.IMAGE, MediaRole.ANSWER, "a1.png"));
        category.addQuestion(q1);

        Question q2 = new Question("2 + 2?", null,
                List.of(new McOption("a", "4", true), new McOption("b", "5", false)));
        q2.setPosition(1);
        category.addQuestion(q2);

        quiz.addCategory(category);
        return quizzes.saveAndFlush(quiz);
    }

    @Test
    void fullGameLifecycleAndPlayerMediaVisibility() {
        Quiz quiz = saveQuizWithTwoMcQuestions();
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();
        Long q2Id = quiz.getCategories().getFirst().getQuestions().get(1).getId();
        Long qMediaId = quiz.getCategories().getFirst().getQuestions().get(0).getMedia().get(0).getId();
        Long aMediaId = quiz.getCategories().getFirst().getQuestions().get(0).getMedia().get(1).getId();

        GameSnapshot created = gameService.createGame(quiz.getId(), GameMode.TEAMS);
        Long gameId = created.id();
        assertThat(created.phase()).isEqualTo(GamePhase.LOBBY);
        assertThat(created.currentQuestion()).isNull();
        assertThat(created.playedCount()).isZero();
        assertThat(gameService.listActiveGames()).extracting(g -> g.id()).contains(gameId);
        assertThat(gameService.isMediaVisibleToPlayers(gameId, qMediaId)).isFalse();
        assertThat(gameService.isMediaVisibleToPlayers(gameId, aMediaId)).isFalse();

        GameSnapshot withTeams = gameService.addTeam(gameId, "Alpha");
        Long alphaId = withTeams.teams().get(0).id();
        GameSnapshot withTwo = gameService.addTeam(gameId, "Beta");
        Long betaId = withTwo.teams().get(1).id();
        gameService.removeTeam(gameId, betaId);

        GameSnapshot board = gameService.start(gameId);
        assertThat(board.phase()).isEqualTo(GamePhase.BOARD);
        assertThat(board.currentQuestionId()).isNull();
        assertThat(board.currentQuestion()).isNull();
        assertThat(board.playedCount()).isZero();
        assertThat(board.board()).hasSize(1);
        assertThat(board.board().getFirst().tiles()).allMatch(t -> !t.played());
        assertThat(gameService.isMediaVisibleToPlayers(gameId, qMediaId)).isFalse();

        GameSnapshot opened = gameService.selectQuestion(gameId, q1Id);
        assertThat(opened.phase()).isEqualTo(GamePhase.QUESTION_OPEN);
        assertThat(opened.currentQuestionId()).isEqualTo(q1Id);
        assertThat(opened.currentCategoryName()).isEqualTo("General");
        assertThat(opened.playedCount()).isEqualTo(1);
        assertThat(opened.board().getFirst().tiles().get(0).played()).isTrue();
        assertThat(opened.board().getFirst().tiles().get(1).played()).isFalse();

        // Player view before reveal hides correct/explanation/answer media
        GameSnapshot playerOpen = gameService.getPlayerSnapshot(gameId);
        assertThat(playerOpen.currentQuestion().explanation()).isNull();
        assertThat(playerOpen.currentQuestion().data()).isInstanceOf(MultipleChoiceType.PlayerData.class);
        assertThat(gameService.isMediaVisibleToPlayers(gameId, qMediaId)).isTrue();
        assertThat(gameService.isMediaVisibleToPlayers(gameId, aMediaId)).isFalse();

        // Direct QUESTION_OPEN -> REVEAL (LOCKED optional in v1)
        gameService.reveal(gameId);
        GameSnapshot playerRevealed = gameService.getPlayerSnapshot(gameId);
        assertThat(playerRevealed.currentQuestion().explanation()).isEqualTo("Paris since 987");
        assertThat(playerRevealed.currentQuestion().data()).isInstanceOf(MultipleChoiceType.RevealedData.class);
        assertThat(gameService.isMediaVisibleToPlayers(gameId, aMediaId)).isTrue();

        // Award points and return to board
        GameSnapshot scored = gameService.adjustScore(gameId, alphaId, 2, "Correct", q1Id);
        assertThat(scored.teams()).containsExactly(new TeamState(alphaId, "Alpha", 2));

        GameSnapshot backToBoard = gameService.returnToBoard(gameId);
        assertThat(backToBoard.phase()).isEqualTo(GamePhase.BOARD);
        assertThat(backToBoard.currentQuestionId()).isNull();
        assertThat(backToBoard.currentQuestion()).isNull();
        assertThat(gameService.isMediaVisibleToPlayers(gameId, qMediaId)).isFalse();

        // Select question 2, lock, reveal, return to board, then finish
        GameSnapshot q2Open = gameService.selectQuestion(gameId, q2Id);
        assertThat(q2Open.phase()).isEqualTo(GamePhase.QUESTION_OPEN);
        assertThat(q2Open.currentQuestionId()).isEqualTo(q2Id);
        assertThat(q2Open.playedCount()).isEqualTo(2);

        gameService.lock(gameId);
        gameService.reveal(gameId);
        gameService.returnToBoard(gameId);
        GameSnapshot finished = gameService.finish(gameId);
        assertThat(finished.phase()).isEqualTo(GamePhase.FINISHED);
        assertThat(finished.currentQuestion()).isNull();
        assertThat(gameService.listActiveGames()).extracting(g -> g.id()).doesNotContain(gameId);
    }

    @Test
    void resumesFromEventLogWhenCachedStateIsClearedAndIsolatesQuizEdits() {
        Quiz quiz = saveQuizWithTwoMcQuestions();
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();
        Long gameId = gameService.createGame(quiz.getId(), GameMode.SOLO).id();
        GameSnapshot afterTeam = gameService.addTeam(gameId, "Solo");
        Long teamId = afterTeam.teams().get(0).id();
        gameService.start(gameId);
        gameService.selectQuestion(gameId, q1Id);
        gameService.adjustScore(gameId, teamId, 5, "Great", null);

        // Mutate the original quiz after game creation
        quiz.setName("Renamed Quiz");
        quiz.getCategories().getFirst().getQuestions().get(0).setText("Changed question?");
        quizzes.saveAndFlush(quiz);

        // Wipe cached state_json to simulate crash recovery / full event replay
        Game game = games.findById(gameId).orElseThrow();
        game.setState(null);
        games.saveAndFlush(game);
        em.clear();

        GameSnapshot resumed = gameService.getMasterSnapshot(gameId);
        assertThat(resumed.quizName()).isEqualTo("Trivia");
        assertThat(resumed.currentQuestionId()).isEqualTo(q1Id);
        assertThat(resumed.playedCount()).isEqualTo(1);
        assertThat(resumed.currentQuestion().text()).isEqualTo("Capital of France?");
        assertThat(resumed.phase()).isEqualTo(GamePhase.QUESTION_OPEN);
        assertThat(resumed.teams()).containsExactly(new TeamState(teamId, "Solo", 5));
    }

    @Test
    void rejectsInvalidCommandsAndEmptyQuiz() {
        Quiz emptyQuiz = quizzes.saveAndFlush(new Quiz("Empty", null));
        assertThatThrownBy(() -> gameService.createGame(emptyQuiz.getId(), GameMode.TEAMS))
                .isInstanceOf(BadRequestException.class);

        Quiz quiz = saveQuizWithTwoMcQuestions();
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();
        Long gameId = gameService.createGame(quiz.getId(), GameMode.TEAMS).id();
        gameService.addTeam(gameId, "Alpha");
        assertThatThrownBy(() -> gameService.addTeam(gameId, "alpha"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.selectQuestion(gameId, q1Id))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.reveal(gameId))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.returnToBoard(gameId))
                .isInstanceOf(BadRequestException.class);

        gameService.start(gameId);
        assertThatThrownBy(() -> gameService.start(gameId))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.returnToBoard(gameId))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.selectQuestion(gameId, 99999L))
                .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> gameService.adjustScore(gameId, 9999L, 1, null, null))
                .isInstanceOf(NotFoundException.class);

        gameService.selectQuestion(gameId, q1Id);
        gameService.reveal(gameId);
        gameService.returnToBoard(gameId);
        assertThatThrownBy(() -> gameService.selectQuestion(gameId, q1Id))
                .isInstanceOf(BadRequestException.class);
    }
}
