package com.fonda.quizmaster.game;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Pure, deterministic event folder that derives GameState from recorded game_event rows. */
public final class GameStateReducer {

    private GameStateReducer() {}

    public static GameState replay(GameState base, List<GameEvent> events) {
        GameState current = base;
        for (GameEvent event : events) {
            current = apply(current, event);
        }
        return current;
    }

    public static GameState apply(GameState state, GameEvent event) {
        return apply(state, event.getGameId(), event.getSeq(), event.getPayload());
    }

    public static GameState apply(GameState state, Long gameId, int seq, GameEventPayload payload) {
        if (payload instanceof GameEventPayload.GameCreated created) {
            if (state != null || seq != 1) {
                throw new IllegalStateException("GAME_CREATED must be the first event (seq 1)");
            }
            return new GameState(
                    gameId, created.quiz(), created.mode(), GamePhase.LOBBY, null,
                    Set.of(), Set.of(), Map.of(), Map.of(), List.of(), null, seq);
        }

        if (state == null) {
            throw new IllegalStateException("Cannot apply " + payload.eventType() + " before GAME_CREATED");
        }
        if (seq != state.lastSeq() + 1) {
            throw new IllegalStateException(
                    "Expected seq " + (state.lastSeq() + 1) + " but got " + seq + " for game " + gameId);
        }

        return switch (payload) {
            case GameEventPayload.GameCreated _ -> throw new AssertionError("Handled above");
            case GameEventPayload.TeamCreated e -> addTeam(state, seq, e);
            case GameEventPayload.TeamColorChanged e -> changeTeamColor(state, seq, e);
            case GameEventPayload.TeamRemoved e -> removeTeam(state, seq, e);
            case GameEventPayload.TeamsReordered e -> reorderTeams(state, seq, e);
            case GameEventPayload.TurnChanged e -> state.withCurrentTeam(e.teamId(), seq);
            case GameEventPayload.BoardShown _ -> state.withPhase(GamePhase.BOARD, null, seq);
            case GameEventPayload.QuestionOpened e -> state.withOpenedQuestion(e.questionId(), seq);
            case GameEventPayload.QuestionAttempted e -> state.withAttempted(e.questionId(), e.teamId(), seq);
            case GameEventPayload.QuestionLocked _ -> state.withPhase(GamePhase.LOCKED, state.currentQuestionId(), seq);
            case GameEventPayload.Revealed e -> state.withRevealed(e.questionId(), e.teamId(), seq);
            case GameEventPayload.ScoreAdjusted e -> adjustScore(state, seq, e);
            case GameEventPayload.GameFinished _ -> state.withPhase(GamePhase.FINISHED, null, seq);
            case GameEventPayload.AnswerSubmitted _, GameEventPayload.AnswerGraded _ -> state.withSeq(seq);
        };
    }

    private static GameState addTeam(GameState state, int seq, GameEventPayload.TeamCreated e) {
        List<TeamState> next = new ArrayList<>(state.teams());
        TeamColor color = e.color() != null ? e.color() : TeamColor.nextUnused(state.teams());
        next.add(new TeamState(e.teamId(), e.name(), 0, color));
        return state.withTeams(next, seq);
    }

    private static GameState changeTeamColor(GameState state, int seq, GameEventPayload.TeamColorChanged e) {
        List<TeamState> next = state.teams().stream()
                .map(t -> t.id().equals(e.teamId())
                        ? new TeamState(t.id(), t.name(), t.score(), e.color())
                        : t)
                .toList();
        return state.withTeams(next, seq);
    }

    private static GameState removeTeam(GameState state, int seq, GameEventPayload.TeamRemoved e) {
        List<TeamState> next = state.teams().stream()
                .filter(t -> !t.id().equals(e.teamId()))
                .toList();
        return state.withTeams(next, seq);
    }

    private static GameState reorderTeams(GameState state, int seq, GameEventPayload.TeamsReordered e) {
        Map<Long, TeamState> byId = state.teams().stream()
                .collect(Collectors.toMap(TeamState::id, Function.identity()));
        List<TeamState> next = e.teamIds().stream()
                .map(id -> {
                    TeamState team = byId.get(id);
                    if (team == null) {
                        throw new IllegalStateException("Unknown teamId in TEAMS_REORDERED: " + id);
                    }
                    return team;
                })
                .toList();
        return state.withTeams(next, seq);
    }

    private static GameState adjustScore(GameState state, int seq, GameEventPayload.ScoreAdjusted e) {
        List<TeamState> next = state.teams().stream()
                .map(t -> t.id().equals(e.teamId())
                        ? new TeamState(t.id(), t.name(), t.score() + e.delta(), t.color())
                        : t)
                .toList();
        return state.withTeams(next, seq);
    }
}
