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

    GameState withPhase(GamePhase nextPhase, Integer nextQuestionIndex, int seq) {
        return new GameState(gameId, quiz, mode, nextPhase, nextQuestionIndex, teams, seq);
    }

    GameState withTeams(List<TeamState> nextTeams, int seq) {
        return new GameState(gameId, quiz, mode, phase, currentQuestionIndex, nextTeams, seq);
    }

    GameState withSeq(int seq) {
        return new GameState(gameId, quiz, mode, phase, currentQuestionIndex, teams, seq);
    }
}
