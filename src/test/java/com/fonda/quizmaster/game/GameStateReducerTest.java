package com.fonda.quizmaster.game;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.quiz.QuizSettings;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class GameStateReducerTest {

    private static final Long GAME_ID = 1L;

    private QuizSnapshot twoQuestionQuiz() {
        QuestionSnapshot q1 = new QuestionSnapshot(
                10L, 0, QuestionKind.MULTIPLE_CHOICE, "Q1", null,
                List.of(new McOption("a", "Yes", true)), 1, List.of());
        QuestionSnapshot q2 = new QuestionSnapshot(
                20L, 1, QuestionKind.MULTIPLE_CHOICE, "Q2", null,
                List.of(new McOption("a", "No", true)), 2, List.of());
        CategorySnapshot cat = new CategorySnapshot(1L, 0, "General", null, List.of(q1, q2));
        return new QuizSnapshot(99L, "Demo", null, QuizSettings.defaults(), List.of(cat));
    }

    private GameEvent event(int seq, GameEventPayload payload) {
        return new GameEvent(GAME_ID, seq, payload, Instant.EPOCH);
    }

    @Test
    void fullLifecycleAndSnapshotResumeProduceIdenticalState() {
        List<GameEvent> log = List.of(
                event(1, new GameEventPayload.GameCreated(twoQuestionQuiz(), GameMode.TEAMS)),
                event(2, new GameEventPayload.TeamCreated(100L, "Alpha")),
                event(3, new GameEventPayload.TeamCreated(101L, "Beta")),
                event(4, new GameEventPayload.TeamRemoved(101L)),
                event(5, new GameEventPayload.QuestionOpened(0, 10L)),
                event(6, new GameEventPayload.QuestionLocked(0, 10L)),
                event(7, new GameEventPayload.Revealed(0, 10L)),
                event(8, new GameEventPayload.ScoreAdjusted(100L, 2, "Correct", 10L)),
                event(9, new GameEventPayload.TeamCreated(102L, "Latecomers")),
                event(10, new GameEventPayload.QuestionOpened(1, 20L)),
                event(11, new GameEventPayload.Revealed(1, 20L)),
                event(12, new GameEventPayload.ScoreAdjusted(102L, 3, "Bonus", 20L)),
                event(13, new GameEventPayload.ScoreAdjusted(100L, -1, "Penalty", null)),
                event(14, new GameEventPayload.GameFinished()));

        GameState fullReplay = GameStateReducer.replay(null, log);

        GameState midSnapshot = GameStateReducer.replay(null, log.subList(0, 7));
        assertThat(midSnapshot.phase()).isEqualTo(GamePhase.REVEAL);
        assertThat(midSnapshot.status()).isEqualTo(GameStatus.RUNNING);
        assertThat(midSnapshot.currentQuestionIndex()).isEqualTo(0);

        GameState resumed = GameStateReducer.replay(midSnapshot, log.subList(7, log.size()));
        assertThat(resumed).isEqualTo(fullReplay);

        assertThat(fullReplay.phase()).isEqualTo(GamePhase.FINISHED);
        assertThat(fullReplay.status()).isEqualTo(GameStatus.FINISHED);
        assertThat(fullReplay.currentQuestionIndex()).isNull();
        assertThat(fullReplay.lastSeq()).isEqualTo(14);
        assertThat(fullReplay.teams()).containsExactly(
                new TeamState(100L, "Alpha", 1),
                new TeamState(102L, "Latecomers", 3));
    }

    @Test
    void rejectsCorruptEventSequence() {
        assertThatThrownBy(() -> GameStateReducer.apply(
                null, event(1, new GameEventPayload.GameFinished())))
                .isInstanceOf(IllegalStateException.class);

        GameState lobby = GameStateReducer.apply(
                null, event(1, new GameEventPayload.GameCreated(twoQuestionQuiz(), GameMode.TEAMS)));

        assertThatThrownBy(() -> GameStateReducer.apply(
                lobby, event(2, new GameEventPayload.GameCreated(twoQuestionQuiz(), GameMode.TEAMS))))
                .isInstanceOf(IllegalStateException.class);

        assertThatThrownBy(() -> GameStateReducer.apply(
                lobby, event(3, new GameEventPayload.GameFinished())))
                .isInstanceOf(IllegalStateException.class);
    }
}
