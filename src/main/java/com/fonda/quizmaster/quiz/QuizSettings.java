package com.fonda.quizmaster.quiz;

import jakarta.validation.constraints.Min;

public record QuizSettings(@Min(0) int defaultPoints) {

    public static QuizSettings defaults() {
        return new QuizSettings(1);
    }
}

