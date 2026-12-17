package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.Question;
import com.fonda.quizmaster.quiz.QuestionKind;
import java.util.List;

public record QuestionResponse(
        Long id,
        int position,
        QuestionKind type,
        String text,
        String explanation,
        List<McOption> options,
        int points,
        List<MediaResponse> media) {

    public static QuestionResponse from(Question question) {
        return new QuestionResponse(
                question.getId(),
                question.getPosition(),
                question.getType(),
                question.getText(),
                question.getExplanation(),
                List.copyOf(question.getOptions()),
                question.getPoints(),
                question.getMedia().stream().map(MediaResponse::from).toList());
    }
}
