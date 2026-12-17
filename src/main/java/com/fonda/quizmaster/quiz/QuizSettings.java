package com.fonda.quizmaster.quiz;

public record QuizSettings(int defaultPoints) {

    public static QuizSettings defaults() {
        return new QuizSettings(1);
    }
}

