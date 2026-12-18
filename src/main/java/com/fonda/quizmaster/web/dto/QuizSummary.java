package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.Quiz;
import com.fonda.quizmaster.quiz.QuizSettings;
import java.time.Instant;

public record QuizSummary(
        Long id,
        String name,
        String description,
        QuizSettings settings,
        Instant createdAt,
        int categoryCount,
        int questionCount) {

    public static QuizSummary from(Quiz quiz) {
        int questionCount = quiz.getCategories().stream()
                .mapToInt(c -> c.getQuestions().size())
                .sum();
        return new QuizSummary(
                quiz.getId(),
                quiz.getName(),
                quiz.getDescription(),
                quiz.getSettings(),
                quiz.getCreatedAt(),
                quiz.getCategories().size(),
                questionCount);
    }
}
