package com.fonda.quizmaster.quiz;

/** One option of a question. The answer is the option(s) with correct=true. */
public record McOption(String id, String text, boolean correct) {}

