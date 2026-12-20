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
                event(2, new GameEventPayload.TeamCreated(100L, "Alpha", TeamColor.RED)),
                event(3, new GameEventPayload.TeamCreated(101L, "Beta", TeamColor.BLUE)),
                event(4, new GameEventPayload.TeamRemoved(101L)),
                event(5, new GameEventPayload.BoardShown()),
                event(6, new GameEventPayload.QuestionOpened(10L)),
                event(7, new GameEventPayload.QuestionLocked(10L)),
                event(8, new GameEventPayload.Revealed(10L, 100L)),
                event(9, new GameEventPayload.ScoreAdjusted(100L, 2, "Correct", 10L)),
                event(10, new GameEventPayload.TeamCreated(102L, "Latecomers", TeamColor.GREEN)),
                event(11, new GameEventPayload.BoardShown()),
                event(12, new GameEventPayload.QuestionOpened(20L)),
                event(13, new GameEventPayload.Revealed(20L, 102L)),
                event(14, new GameEventPayload.ScoreAdjusted(102L, 3, "Bonus", 20L)),
                event(15, new GameEventPayload.ScoreAdjusted(100L, -1, "Penalty", null)),
                event(16, new GameEventPayload.GameFinished()));

        GameState fullReplay = GameStateReducer.replay(null, log);

        GameState boardSnapshot = GameStateReducer.replay(null, log.subList(0, 5));
        assertThat(boardSnapshot.phase()).isEqualTo(GamePhase.BOARD);
        assertThat(boardSnapshot.status()).isEqualTo(GameStatus.RUNNING);
        assertThat(boardSnapshot.currentQuestionId()).isNull();
        assertThat(boardSnapshot.openedQuestionIds()).isEmpty();
        assertThat(boardSnapshot.revealedQuestionIds()).isEmpty();

        GameState midSnapshot = GameStateReducer.replay(null, log.subList(0, 8));
        assertThat(midSnapshot.phase()).isEqualTo(GamePhase.REVEAL);
        assertThat(midSnapshot.status()).isEqualTo(GameStatus.RUNNING);
        assertThat(midSnapshot.currentQuestionId()).isEqualTo(10L);
        assertThat(midSnapshot.openedQuestionIds()).containsExactly(10L);
        assertThat(midSnapshot.revealedQuestionIds()).containsExactly(10L);

        GameState resumed = GameStateReducer.replay(midSnapshot, log.subList(8, log.size()));
        assertThat(resumed).isEqualTo(fullReplay);

        assertThat(fullReplay.phase()).isEqualTo(GamePhase.FINISHED);
        assertThat(fullReplay.status()).isEqualTo(GameStatus.FINISHED);
        assertThat(fullReplay.currentQuestionId()).isNull();
        assertThat(fullReplay.openedQuestionIds()).containsExactlyInAnyOrder(10L, 20L);
        assertThat(fullReplay.revealedQuestionIds()).containsExactlyInAnyOrder(10L, 20L);
        assertThat(fullReplay.lastSeq()).isEqualTo(16);
        assertThat(fullReplay.teams()).containsExactly(
                new TeamState(100L, "Alpha", 1, TeamColor.RED),
                new TeamState(102L, "Latecomers", 3, TeamColor.GREEN));
        assertThat(fullReplay.solvedByTeamId(10L)).isEqualTo(100L);
        assertThat(fullReplay.solvedByTeamId(20L)).isEqualTo(102L);
    }

    @Test
    void replaysQuestionAttemptedAndTracksTriesAcrossRounds() {
        List<GameEvent> log = List.of(
                event(1, new GameEventPayload.GameCreated(twoQuestionQuiz(), GameMode.TEAMS)),
                event(2, new GameEventPayload.TeamCreated(100L, "Alpha", TeamColor.RED)),
                event(3, new GameEventPayload.TeamCreated(101L, "Beta", TeamColor.BLUE)),
                event(4, new GameEventPayload.BoardShown()),
                event(5, new GameEventPayload.QuestionOpened(10L)),
                event(6, new GameEventPayload.QuestionAttempted(10L, 100L)),
                event(7, new GameEventPayload.BoardShown()),
                event(8, new GameEventPayload.QuestionOpened(10L)),
                event(9, new GameEventPayload.QuestionAttempted(10L, 101L)),
                event(10, new GameEventPayload.BoardShown()),
                event(11, new GameEventPayload.QuestionOpened(10L)),
                event(12, new GameEventPayload.Revealed(10L, 100L)));

        GameState full = GameStateReducer.replay(null, log);
        GameState mid = GameStateReducer.replay(null, log.subList(0, 7));
        GameState resumed = GameStateReducer.replay(mid, log.subList(7, log.size()));

        assertThat(resumed).isEqualTo(full);
        assertThat(mid.openedQuestionIds()).containsExactly(10L);
        assertThat(mid.revealedQuestionIds()).isEmpty();
        assertThat(mid.triesFor(10L)).isEqualTo(1);
        assertThat(mid.attemptsFor(10L)).containsExactly(new QuestionAttempt(100L, false));
        assertThat(mid.solvedByTeamId(10L)).isNull();
        assertThat(full.triesFor(10L)).isEqualTo(2);
        assertThat(full.revealedQuestionIds()).containsExactly(10L);
        assertThat(full.solvedByTeamId(10L)).isEqualTo(100L);
        assertThat(full.attemptsFor(10L)).containsExactly(
                new QuestionAttempt(100L, false),
                new QuestionAttempt(101L, false),
                new QuestionAttempt(100L, true));
    }

    @Test
    void replaysTeamColorChangedAndLegacyNullFields() {
        List<GameEvent> log = List.of(
                event(1, new GameEventPayload.GameCreated(twoQuestionQuiz(), GameMode.TEAMS)),
                event(2, new GameEventPayload.TeamCreated(100L, "Alpha", null)),
                event(3, new GameEventPayload.TeamCreated(101L, "Beta", null)),
                event(4, new GameEventPayload.TeamColorChanged(100L, TeamColor.PURPLE)),
                event(5, new GameEventPayload.BoardShown()),
                event(6, new GameEventPayload.QuestionOpened(10L)),
                event(7, new GameEventPayload.QuestionAttempted(10L, null)),
                event(8, new GameEventPayload.Revealed(10L, null)));

        GameState full = GameStateReducer.replay(null, log);
        GameState mid = GameStateReducer.replay(null, log.subList(0, 4));
        GameState resumed = GameStateReducer.replay(mid, log.subList(4, log.size()));

        assertThat(resumed).isEqualTo(full);
        assertThat(full.teams()).containsExactly(
                new TeamState(100L, "Alpha", 0, TeamColor.PURPLE),
                new TeamState(101L, "Beta", 0, TeamColor.BLUE));
        assertThat(full.triesFor(10L)).isEqualTo(1);
        assertThat(full.attemptsFor(10L)).isEmpty();
        assertThat(full.solvedByTeamId(10L)).isNull();
    }

    @Test
    void replaysTeamsReorderedAndTurnChangedAndClearsTurnOnFinish() {
        List<GameEvent> log = List.of(
                event(1, new GameEventPayload.GameCreated(twoQuestionQuiz(), GameMode.TEAMS)),
                event(2, new GameEventPayload.TeamCreated(100L, "Alpha", TeamColor.RED)),
                event(3, new GameEventPayload.TeamCreated(101L, "Beta", TeamColor.BLUE)),
                event(4, new GameEventPayload.TeamCreated(102L, "Gamma", TeamColor.GREEN)),
                event(5, new GameEventPayload.TeamsReordered(List.of(102L, 100L, 101L))),
                event(6, new GameEventPayload.BoardShown()),
                event(7, new GameEventPayload.TurnChanged(102L)),
                event(8, new GameEventPayload.TurnChanged(100L)),
                event(9, new GameEventPayload.GameFinished()));

        GameState full = GameStateReducer.replay(null, log);
        GameState running = GameStateReducer.replay(null, log.subList(0, 7));
        GameState resumed = GameStateReducer.replay(running, log.subList(7, log.size()));

        assertThat(resumed).isEqualTo(full);
        assertThat(running.teams()).extracting(TeamState::id).containsExactly(102L, 100L, 101L);
        assertThat(running.currentTeamId()).isEqualTo(102L);
        assertThat(full.currentTeamId()).isNull();
        assertThat(full.phase()).isEqualTo(GamePhase.FINISHED);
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
