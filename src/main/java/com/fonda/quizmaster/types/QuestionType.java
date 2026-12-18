package com.fonda.quizmaster.types;

import com.fonda.quizmaster.game.QuestionSnapshot;
import com.fonda.quizmaster.quiz.QuestionKind;

/** Plugin interface implemented by each question type bean. */
public interface QuestionType {

    QuestionKind id();

    QuestionView buildPlayerView(QuestionSnapshot question, PlayerViewContext ctx);

    QuestionView buildMasterView(QuestionSnapshot question);

    /** Reserved for v2 player input. */
    default Submission accept(AnswerInput answer, AnswerContext ctx) {
        throw new UnsupportedOperationException("Player input is not enabled in v1");
    }

    /** Reserved for v2 auto/master grading. */
    default GradeResult grade(QuestionSnapshot question, Submission submission) {
        throw new UnsupportedOperationException("Auto-grading is not enabled in v1");
    }

    record AnswerInput(String payloadJson) {}

    record AnswerContext(Long gameId, Long teamId, Long questionId) {}

    record Submission(Long teamId, Long questionId, String payloadJson) {}

    enum GradeStatus {
        GRADED,
        PENDING_MASTER
    }

    record GradeResult(GradeStatus status, boolean correct, int points) {}
}
