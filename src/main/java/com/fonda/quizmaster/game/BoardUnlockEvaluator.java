package com.fonda.quizmaster.game;

import com.fonda.quizmaster.quiz.UnlockRule;
import com.fonda.quizmaster.web.dto.UnlockConditionView;

final class BoardUnlockEvaluator {

    private BoardUnlockEvaluator() {}

    static boolean isLocked(GameState state, int zeroBasedPosition) {
        UnlockRule rule = state.quiz().settings().unlockRule();
        if (rule == null) {
            return false;
        }
        int oneBasedPosition = zeroBasedPosition + 1;
        if (oneBasedPosition < rule.fromPosition()) {
            return false;
        }
        return !isSatisfied(state, rule);
    }

    static UnlockConditionView unlockCondition(GameState state, int zeroBasedPosition) {
        if (!isLocked(state, zeroBasedPosition)) {
            return null;
        }
        UnlockRule rule = state.quiz().settings().unlockRule();
        return new UnlockConditionView(rule.kind(), rule.threshold());
    }

    static String unlockHint(GameState state, int zeroBasedPosition) {
        if (!isLocked(state, zeroBasedPosition)) {
            return null;
        }
        UnlockRule rule = state.quiz().settings().unlockRule();
        return switch (rule.kind()) {
            case TOTAL_SCORE -> rule.threshold() + " total pts";
            case TEAM_SCORE -> rule.threshold() + " team pts";
            case POSITIONS_CLEARED -> rule.threshold() == 1
                    ? "Clear 1"
                    : "Clear 1-" + rule.threshold();
        };
    }

    private static boolean isSatisfied(GameState state, UnlockRule rule) {
        return switch (rule.kind()) {
            case TOTAL_SCORE -> state.teams().stream().mapToInt(TeamState::score).sum() >= rule.threshold();
            case TEAM_SCORE -> state.teams().stream().anyMatch(t -> t.score() >= rule.threshold());
            case POSITIONS_CLEARED -> {
                int maxZeroBased = rule.threshold() - 1;
                yield state.quiz().allQuestions().stream()
                        .filter(q -> q.position() <= maxZeroBased)
                        .allMatch(q -> state.isClosed(q.id()));
            }
        };
    }
}
