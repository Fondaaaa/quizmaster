package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.quiz.Quiz;
import com.fonda.quizmaster.quiz.QuizSettings;
import java.time.Instant;

public record QuizSummary(
        Long id,
        String name,
        String description,
        QuestionKind type,
        QuizSettings settings,
        Instant createdAt,
        int questionCount) {

    public static QuizSummary from(Quiz quiz) {
        return new QuizSummary(
                quiz.getId(),
                quiz.getName(),
                quiz.getDescription(),
                quiz.getType(),
                quiz.getSettings(),
                quiz.getCreatedAt(),
                quiz.getQuestions().size());
    }
}
