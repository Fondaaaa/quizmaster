package com.fonda.quizmaster.game;

import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.Question;
import com.fonda.quizmaster.quiz.QuestionKind;
import java.util.List;

/** Immutable snapshot of a question at game creation time, with its effective type resolved. */
public record QuestionSnapshot(
        Long id,
        int position,
        QuestionKind type,
        String text,
        String explanation,
        List<McOption> options,
        int points,
        List<MediaRef> media) {

    public QuestionSnapshot {
        options = options == null ? List.of() : List.copyOf(options);
        media = media == null ? List.of() : List.copyOf(media);
    }

    public static QuestionSnapshot from(Question question, QuestionKind defaultType) {
        QuestionKind effectiveType = question.getType() != null ? question.getType() : defaultType;
        List<MediaRef> mediaRefs = question.getMedia().stream()
                .map(MediaRef::from)
                .toList();
        return new QuestionSnapshot(
                question.getId(),
                question.getPosition(),
                effectiveType,
                question.getText(),
                question.getExplanation(),
                question.getOptions(),
                question.getPoints(),
                mediaRefs);
    }
}
