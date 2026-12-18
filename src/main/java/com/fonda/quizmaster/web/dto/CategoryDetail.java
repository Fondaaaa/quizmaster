package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.Category;
import com.fonda.quizmaster.quiz.QuestionKind;
import java.util.List;

public record CategoryDetail(
        Long id,
        int position,
        String name,
        String description,
        QuestionKind type,
        int defaultPoints,
        List<QuestionResponse> questions) {

    public static CategoryDetail from(Category category) {
        return new CategoryDetail(
                category.getId(),
                category.getPosition(),
                category.getName(),
                category.getDescription(),
                category.getType(),
                category.getDefaultPoints(),
                category.getQuestions().stream().map(QuestionResponse::from).toList());
    }
}
