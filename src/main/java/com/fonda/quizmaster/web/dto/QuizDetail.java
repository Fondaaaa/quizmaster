package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.Quiz;
import com.fonda.quizmaster.quiz.QuizSettings;
import java.time.Instant;
import java.util.List;

public record QuizDetail(
        Long id,
        String name,
        String description,
        QuizSettings settings,
        Instant createdAt,
        List<CategoryDetail> categories) {

    public static QuizDetail from(Quiz quiz) {
        return new QuizDetail(
                quiz.getId(),
                quiz.getName(),
                quiz.getDescription(),
                quiz.getSettings(),
                quiz.getCreatedAt(),
                quiz.getCategories().stream().map(CategoryDetail::from).toList());
    }
}
