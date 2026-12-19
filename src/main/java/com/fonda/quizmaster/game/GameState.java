package com.fonda.quizmaster.game;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Cached state snapshot of a game, derived exclusively by folding game_event rows. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GameState(
        Long gameId,
        QuizSnapshot quiz,
        GameMode mode,
        GamePhase phase,
        Long currentQuestionId,
        Set<Long> openedQuestionIds,
        Set<Long> revealedQuestionIds,
        Map<Long, Integer> questionTries,
        List<TeamState> teams,
        Long currentTeamId,
        int lastSeq) {

    public GameState {
        openedQuestionIds = openedQuestionIds == null ? Set.of() : Set.copyOf(openedQuestionIds);
        revealedQuestionIds = revealedQuestionIds == null ? Set.of() : Set.copyOf(revealedQuestionIds);
        questionTries = questionTries == null ? Map.of() : Map.copyOf(questionTries);
        teams = teams == null ? List.of() : List.copyOf(teams);
    }

    public GameStatus status() {
        return switch (phase) {
            case LOBBY -> GameStatus.LOBBY;
            case BOARD, QUESTION_OPEN, LOCKED, REVEAL -> GameStatus.RUNNING;
            case FINISHED -> GameStatus.FINISHED;
        };
    }

    public boolean isOpened(Long questionId) {
        return questionId != null && openedQuestionIds.contains(questionId);
    }

    public boolean isRevealed(Long questionId) {
        return questionId != null && revealedQuestionIds.contains(questionId);
    }

    public int triesFor(Long questionId) {
        return questionId == null ? 0 : questionTries.getOrDefault(questionId, 0);
    }

    public boolean isExhausted(Long questionId) {
        Integer maxTries = quiz.settings().maxTries();
        return maxTries != null && triesFor(questionId) >= maxTries;
    }

    public boolean isClosed(Long questionId) {
        return isRevealed(questionId) || isExhausted(questionId);
    }

    public int closedCount() {
        return (int) quiz.allQuestions().stream()
                .filter(q -> isClosed(q.id()))
                .count();
    }

    GameState withPhase(GamePhase nextPhase, Long nextQuestionId, int seq) {
        Long nextTeamId = nextPhase == GamePhase.FINISHED ? null : currentTeamId;
        return new GameState(
                gameId, quiz, mode, nextPhase, nextQuestionId,
                openedQuestionIds, revealedQuestionIds, questionTries, teams, nextTeamId, seq);
    }

    GameState withOpenedQuestion(Long questionId, int seq) {
        Set<Long> nextOpened = new HashSet<>(openedQuestionIds);
        nextOpened.add(questionId);
        return new GameState(
                gameId, quiz, mode, GamePhase.QUESTION_OPEN, questionId,
                nextOpened, revealedQuestionIds, questionTries, teams, currentTeamId, seq);
    }

    GameState withAttempted(Long questionId, int seq) {
        Map<Long, Integer> nextTries = new HashMap<>(questionTries);
        nextTries.merge(questionId, 1, Integer::sum);
        return new GameState(
                gameId, quiz, mode, phase, currentQuestionId,
                openedQuestionIds, revealedQuestionIds, nextTries, teams, currentTeamId, seq);
    }

    GameState withRevealed(Long questionId, int seq) {
        Set<Long> nextRevealed = new HashSet<>(revealedQuestionIds);
        nextRevealed.add(questionId);
        return new GameState(
                gameId, quiz, mode, GamePhase.REVEAL, questionId,
                openedQuestionIds, nextRevealed, questionTries, teams, currentTeamId, seq);
    }

    GameState withTeams(List<TeamState> nextTeams, int seq) {
        return new GameState(
                gameId, quiz, mode, phase, currentQuestionId,
                openedQuestionIds, revealedQuestionIds, questionTries, nextTeams, currentTeamId, seq);
    }

    GameState withCurrentTeam(Long nextTeamId, int seq) {
        return new GameState(
                gameId, quiz, mode, phase, currentQuestionId,
                openedQuestionIds, revealedQuestionIds, questionTries, teams, nextTeamId, seq);
    }

    GameState withSeq(int seq) {
        return new GameState(
                gameId, quiz, mode, phase, currentQuestionId,
                openedQuestionIds, revealedQuestionIds, questionTries, teams, currentTeamId, seq);
    }
}
