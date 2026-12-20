package com.fonda.quizmaster.game;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import java.util.List;

@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "kind")
@JsonSubTypes({
    @JsonSubTypes.Type(value = GameEventPayload.GameCreated.class, name = "GAME_CREATED"),
    @JsonSubTypes.Type(value = GameEventPayload.TeamCreated.class, name = "TEAM_CREATED"),
    @JsonSubTypes.Type(value = GameEventPayload.TeamColorChanged.class, name = "TEAM_COLOR_CHANGED"),
    @JsonSubTypes.Type(value = GameEventPayload.TeamRemoved.class, name = "TEAM_REMOVED"),
    @JsonSubTypes.Type(value = GameEventPayload.TeamsReordered.class, name = "TEAMS_REORDERED"),
    @JsonSubTypes.Type(value = GameEventPayload.TurnChanged.class, name = "TURN_CHANGED"),
    @JsonSubTypes.Type(value = GameEventPayload.BoardShown.class, name = "BOARD_SHOWN"),
    @JsonSubTypes.Type(value = GameEventPayload.QuestionOpened.class, name = "QUESTION_OPENED"),
    @JsonSubTypes.Type(value = GameEventPayload.QuestionAttempted.class, name = "QUESTION_ATTEMPTED"),
    @JsonSubTypes.Type(value = GameEventPayload.AnswerSubmitted.class, name = "ANSWER_SUBMITTED"),
    @JsonSubTypes.Type(value = GameEventPayload.QuestionLocked.class, name = "QUESTION_LOCKED"),
    @JsonSubTypes.Type(value = GameEventPayload.AnswerGraded.class, name = "ANSWER_GRADED"),
    @JsonSubTypes.Type(value = GameEventPayload.Revealed.class, name = "REVEALED"),
    @JsonSubTypes.Type(value = GameEventPayload.ScoreAdjusted.class, name = "SCORE_ADJUSTED"),
    @JsonSubTypes.Type(value = GameEventPayload.GameFinished.class, name = "GAME_FINISHED")
})
public sealed interface GameEventPayload {

    GameEventType eventType();

    record GameCreated(QuizSnapshot quiz, GameMode mode) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.GAME_CREATED;
        }
    }

    record TeamCreated(Long teamId, String name, TeamColor color) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.TEAM_CREATED;
        }
    }

    record TeamColorChanged(Long teamId, TeamColor color) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.TEAM_COLOR_CHANGED;
        }
    }

    record TeamRemoved(Long teamId) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.TEAM_REMOVED;
        }
    }

    record TeamsReordered(List<Long> teamIds) implements GameEventPayload {
        public TeamsReordered {
            teamIds = teamIds == null ? List.of() : List.copyOf(teamIds);
        }

        @Override
        public GameEventType eventType() {
            return GameEventType.TEAMS_REORDERED;
        }
    }

    record TurnChanged(Long teamId) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.TURN_CHANGED;
        }
    }

    record BoardShown() implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.BOARD_SHOWN;
        }
    }

    record QuestionOpened(Long questionId) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.QUESTION_OPENED;
        }
    }

    record QuestionAttempted(Long questionId, Long teamId) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.QUESTION_ATTEMPTED;
        }
    }

    /** Reserved for v2 player input. */
    record AnswerSubmitted(Long teamId, Long questionId, String payloadJson) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.ANSWER_SUBMITTED;
        }
    }

    record QuestionLocked(Long questionId) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.QUESTION_LOCKED;
        }
    }

    /** Reserved for v2 auto/master answer grading. */
    record AnswerGraded(Long teamId, Long questionId, boolean correct, int points) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.ANSWER_GRADED;
        }
    }

    record Revealed(Long questionId, Long teamId) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.REVEALED;
        }
    }

    record ScoreAdjusted(Long teamId, int delta, String reason, Long questionId) implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.SCORE_ADJUSTED;
        }
    }

    record GameFinished() implements GameEventPayload {
        @Override
        public GameEventType eventType() {
            return GameEventType.GAME_FINISHED;
        }
    }
}
