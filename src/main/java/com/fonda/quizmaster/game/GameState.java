package com.fonda.quizmaster.game;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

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
        Map<Long, List<QuestionAttempt>> questionHistory,
        List<TeamState> teams,
        Long currentTeamId,
        int lastSeq) {

    public GameState {
        openedQuestionIds = openedQuestionIds == null ? Set.of() : Set.copyOf(openedQuestionIds);
        revealedQuestionIds = revealedQuestionIds == null ? Set.of() : Set.copyOf(revealedQuestionIds);
        questionTries = questionTries == null ? Map.of() : Map.copyOf(questionTries);
        questionHistory = questionHistory == null
                ? Map.of()
                : questionHistory.entrySet().stream()
                        .collect(Collectors.toUnmodifiableMap(
                                Map.Entry::getKey, e -> List.copyOf(e.getValue())));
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

    public List<QuestionAttempt> attemptsFor(Long questionId) {
        return questionId == null ? List.of() : questionHistory.getOrDefault(questionId, List.of());
    }

    public Long solvedByTeamId(Long questionId) {
        List<QuestionAttempt> attempts = attemptsFor(questionId);
        for (int i = attempts.size() - 1; i >= 0; i--) {
            if (attempts.get(i).correct()) {
                return attempts.get(i).teamId();
            }
        }
        return null;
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
                openedQuestionIds, revealedQuestionIds, questionTries, questionHistory, teams, nextTeamId, seq);
    }

    GameState withOpenedQuestion(Long questionId, int seq) {
        Set<Long> nextOpened = new HashSet<>(openedQuestionIds);
        nextOpened.add(questionId);
        return new GameState(
                gameId, quiz, mode, GamePhase.QUESTION_OPEN, questionId,
                nextOpened, revealedQuestionIds, questionTries, questionHistory, teams, currentTeamId, seq);
    }

    GameState withAttempted(Long questionId, Long teamId, int seq) {
        Map<Long, Integer> nextTries = new HashMap<>(questionTries);
        nextTries.merge(questionId, 1, Integer::sum);
        Map<Long, List<QuestionAttempt>> nextHistory = appendAttempt(questionHistory, questionId, teamId, false);
        return new GameState(
                gameId, quiz, mode, phase, currentQuestionId,
                openedQuestionIds, revealedQuestionIds, nextTries, nextHistory, teams, currentTeamId, seq);
    }

    GameState withRevealed(Long questionId, Long teamId, int seq) {
        Set<Long> nextRevealed = new HashSet<>(revealedQuestionIds);
        nextRevealed.add(questionId);
        Map<Long, List<QuestionAttempt>> nextHistory = appendAttempt(questionHistory, questionId, teamId, true);
        return new GameState(
                gameId, quiz, mode, GamePhase.REVEAL, questionId,
                openedQuestionIds, nextRevealed, questionTries, nextHistory, teams, currentTeamId, seq);
    }

    GameState withTeams(List<TeamState> nextTeams, int seq) {
        return new GameState(
                gameId, quiz, mode, phase, currentQuestionId,
                openedQuestionIds, revealedQuestionIds, questionTries, questionHistory, nextTeams, currentTeamId, seq);
    }

    GameState withCurrentTeam(Long nextTeamId, int seq) {
        return new GameState(
                gameId, quiz, mode, phase, currentQuestionId,
                openedQuestionIds, revealedQuestionIds, questionTries, questionHistory, teams, nextTeamId, seq);
    }

    GameState withSeq(int seq) {
        return new GameState(
                gameId, quiz, mode, phase, currentQuestionId,
                openedQuestionIds, revealedQuestionIds, questionTries, questionHistory, teams, currentTeamId, seq);
    }

    private static Map<Long, List<QuestionAttempt>> appendAttempt(
            Map<Long, List<QuestionAttempt>> history, Long questionId, Long teamId, boolean correct) {
        if (teamId == null) {
            return history;
        }
        Map<Long, List<QuestionAttempt>> next = new HashMap<>(history);
        List<QuestionAttempt> list = new ArrayList<>(next.getOrDefault(questionId, List.of()));
        list.add(new QuestionAttempt(teamId, correct));
        next.put(questionId, List.copyOf(list));
        return next;
    }
}
