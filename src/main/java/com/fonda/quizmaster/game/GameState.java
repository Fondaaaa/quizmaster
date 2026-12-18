package com.fonda.quizmaster.game;

import java.util.List;

/** Cached state snapshot of a game, derived exclusively by folding game_event rows. */
public record GameState(
        Long gameId,
        QuizSnapshot quiz,
        GameMode mode,
        GamePhase phase,
        Integer currentQuestionIndex,
        List<TeamState> teams,
        int lastSeq) {

    public GameState {
        teams = teams == null ? List.of() : List.copyOf(teams);
    }

    public GameStatus status() {
        return switch (phase) {
            case LOBBY -> GameStatus.LOBBY;
            case QUESTION_OPEN, LOCKED, REVEAL -> GameStatus.RUNNING;
            case FINISHED -> GameStatus.FINISHED;
        };
    }
}
