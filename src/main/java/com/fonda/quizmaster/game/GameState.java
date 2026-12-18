package com.fonda.quizmaster.game;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Cached state snapshot of a game, derived exclusively by folding game_event rows. */
public record GameState(
        Long gameId,
        QuizSnapshot quiz,
        GameMode mode,
        GamePhase phase,
        Long currentQuestionId,
        Set<Long> playedQuestionIds,
        List<TeamState> teams,
        int lastSeq) {

    public GameState {
        playedQuestionIds = playedQuestionIds == null ? Set.of() : Set.copyOf(playedQuestionIds);
        teams = teams == null ? List.of() : List.copyOf(teams);
    }

    public GameStatus status() {
        return switch (phase) {
            case LOBBY -> GameStatus.LOBBY;
            case BOARD, QUESTION_OPEN, LOCKED, REVEAL -> GameStatus.RUNNING;
            case FINISHED -> GameStatus.FINISHED;
        };
    }

    GameState withPhase(GamePhase nextPhase, Long nextQuestionId, int seq) {
        return new GameState(gameId, quiz, mode, nextPhase, nextQuestionId, playedQuestionIds, teams, seq);
    }

    GameState withOpenedQuestion(Long questionId, int seq) {
        Set<Long> nextPlayed = new HashSet<>(playedQuestionIds);
        nextPlayed.add(questionId);
        return new GameState(gameId, quiz, mode, GamePhase.QUESTION_OPEN, questionId, nextPlayed, teams, seq);
    }

    GameState withTeams(List<TeamState> nextTeams, int seq) {
        return new GameState(gameId, quiz, mode, phase, currentQuestionId, playedQuestionIds, nextTeams, seq);
    }

    GameState withSeq(int seq) {
        return new GameState(gameId, quiz, mode, phase, currentQuestionId, playedQuestionIds, teams, seq);
    }
}
