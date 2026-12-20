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
import com.fonda.quizmaster.quiz.QuizSettings;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class GameModelTest {

    @Autowired QuizRepository quizzes;
    @Autowired GameRepository games;
    @Autowired TeamRepository teams;
    @Autowired GameEventRepository events;
    @Autowired EntityManager em;

    private Quiz saveSampleQuiz() {
        Quiz quiz = new Quiz("Geo", "World capitals");
        quiz.setSettings(new QuizSettings(List.of(100, 200)));
        Category category = new Category("Europe", null, QuestionKind.MULTIPLE_CHOICE, 2);
        category.setPosition(0);

        Question q1 = new Question("Capital of France?", null,
                List.of(new McOption("a", "Paris", true), new McOption("b", "Rome", false)));
        q1.setPosition(0);
        q1.setPoints(2);
        q1.addMedia(new Media(MediaKind.IMAGE, MediaRole.QUESTION, "q1.png"));
        q1.addMedia(new Media(MediaKind.IMAGE, MediaRole.ANSWER, "a1.png"));
        category.addQuestion(q1);

        Question q2 = new Question("Capital of Italy?", QuestionKind.OPEN,
                List.of(new McOption("a", "Rome", true)));
        q2.setPosition(1);
        q2.setExplanation("Since 1871");
        category.addQuestion(q2);

        quiz.addCategory(category);
        return quizzes.saveAndFlush(quiz);
    }

    @Test
    void roundTripsGameStateAndQuizSnapshot() {
        Quiz quiz = saveSampleQuiz();
        QuizSnapshot snapshot = QuizSnapshot.from(quiz);

        Game game = games.saveAndFlush(new Game(quiz.getId(), GameMode.TEAMS));
        Team alpha = teams.saveAndFlush(new Team(game.getId(), "Alpha", TeamColor.RED));
        Long q1Id = quiz.getCategories().getFirst().getQuestions().getFirst().getId();
        GameState state = new GameState(
                game.getId(),
                snapshot,
                GameMode.TEAMS,
                GamePhase.QUESTION_OPEN,
                q1Id,
                Set.of(q1Id),
                Set.of(),
                Map.of(q1Id, 1),
                Map.of(q1Id, List.of(new QuestionAttempt(alpha.getId(), false))),
                List.of(new TeamState(alpha.getId(), "Alpha", 2, TeamColor.RED)),
                alpha.getId(),
                3);
        game.setStatus(state.status());
        game.setState(state);
        games.saveAndFlush(game);
        em.clear();

        Game loaded = games.findById(game.getId()).orElseThrow();
        assertThat(loaded.getQuizId()).isEqualTo(quiz.getId());
        assertThat(loaded.getStatus()).isEqualTo(GameStatus.RUNNING);
        assertThat(loaded.getMode()).isEqualTo(GameMode.TEAMS);
        assertThat(loaded.getCreatedAt()).isNotNull();

        GameState loadedState = loaded.getState();
        assertThat(loadedState).isEqualTo(state);
        assertThat(loadedState.quiz().categories()).hasSize(1);
        assertThat(loadedState.quiz().categories().getFirst().name()).isEqualTo("Europe");
        assertThat(loadedState.quiz().allQuestions()).hasSize(2);
        // Null question.type resolved to category default MULTIPLE_CHOICE
        assertThat(loadedState.quiz().allQuestions().get(0).type()).isEqualTo(QuestionKind.MULTIPLE_CHOICE);
        assertThat(loadedState.quiz().allQuestions().get(0).media())
                .extracting(MediaRef::role)
                .containsExactly(MediaRole.QUESTION, MediaRole.ANSWER);
        assertThat(loadedState.quiz().allQuestions().get(1).type()).isEqualTo(QuestionKind.OPEN);
    }

    @Test
    void roundTripsAllEventPayloadsAndQueriesBySeq() {
        Quiz quiz = saveSampleQuiz();
        QuizSnapshot snapshot = QuizSnapshot.from(quiz);
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();

        Game game = games.saveAndFlush(new Game(quiz.getId(), GameMode.SOLO));
        Team team = teams.saveAndFlush(new Team(game.getId(), "Player 1", TeamColor.BLUE));
        Instant now = Instant.now();

        List<GameEventPayload> payloads = List.of(
                new GameEventPayload.GameCreated(snapshot, GameMode.SOLO),
                new GameEventPayload.TeamCreated(team.getId(), "Player 1", TeamColor.BLUE),
                new GameEventPayload.TeamColorChanged(team.getId(), TeamColor.TEAL),
                new GameEventPayload.TeamRemoved(team.getId()),
                new GameEventPayload.BoardShown(),
                new GameEventPayload.QuestionOpened(q1Id),
                new GameEventPayload.QuestionAttempted(q1Id, team.getId()),
                new GameEventPayload.AnswerSubmitted(team.getId(), q1Id, "{\"optionId\":\"a\"}"),
                new GameEventPayload.QuestionLocked(q1Id),
                new GameEventPayload.AnswerGraded(team.getId(), q1Id, true, 2),
                new GameEventPayload.Revealed(q1Id, team.getId()),
                new GameEventPayload.ScoreAdjusted(team.getId(), 2, "Correct", q1Id),
                new GameEventPayload.GameFinished());

        for (int i = 0; i < payloads.size(); i++) {
            events.save(new GameEvent(game.getId(), i + 1, payloads.get(i), now));
        }
        events.flush();
        em.clear();

        List<GameEvent> all = events.findByGameIdOrderBySeqAsc(game.getId());
        assertThat(all).hasSize(payloads.size());
        for (int i = 0; i < payloads.size(); i++) {
            assertThat(all.get(i).getSeq()).isEqualTo(i + 1);
            assertThat(all.get(i).getType()).isEqualTo(payloads.get(i).eventType());
            assertThat(all.get(i).getPayload()).isEqualTo(payloads.get(i));
        }

        List<GameEvent> tail = events.findByGameIdAndSeqGreaterThanOrderBySeqAsc(game.getId(), 11);
        assertThat(tail).extracting(GameEvent::getType)
                .containsExactly(GameEventType.SCORE_ADJUSTED, GameEventType.GAME_FINISHED);
    }

    @Test
    void enforcesUniqueTeamNameAndEventSeqPerGame() {
        Quiz quiz = saveSampleQuiz();
        Game game = games.saveAndFlush(new Game(quiz.getId(), GameMode.TEAMS));

        teams.saveAndFlush(new Team(game.getId(), "Alpha"));
        assertThatThrownBy(() -> teams.saveAndFlush(new Team(game.getId(), "Alpha")))
                .isInstanceOf(DataIntegrityViolationException.class);
        em.clear();

        events.saveAndFlush(new GameEvent(game.getId(), 1, new GameEventPayload.GameFinished(), Instant.now()));
        assertThatThrownBy(() -> events.saveAndFlush(
                new GameEvent(game.getId(), 1, new GameEventPayload.GameFinished(), Instant.now())))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void deletingQuizPreservesGameAndSetsQuizIdNull() {
        Quiz quiz = saveSampleQuiz();
        QuizSnapshot snapshot = QuizSnapshot.from(quiz);

        Game game = games.saveAndFlush(new Game(quiz.getId(), GameMode.TEAMS));
        events.saveAndFlush(new GameEvent(
                game.getId(), 1, new GameEventPayload.GameCreated(snapshot, GameMode.TEAMS), Instant.now()));
        em.clear();

        quizzes.deleteById(quiz.getId());
        quizzes.flush();
        em.clear();

        Game loaded = games.findById(game.getId()).orElseThrow();
        assertThat(loaded.getQuizId()).isNull();
        assertThat(events.findByGameIdOrderBySeqAsc(game.getId())).hasSize(1);
    }
}
