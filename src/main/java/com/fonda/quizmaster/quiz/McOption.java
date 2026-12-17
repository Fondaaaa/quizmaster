package com.fonda.quizmaster.quiz;

import jakarta.validation.constraints.NotBlank;

/** One option of a question. The answer is the option(s) with correct=true. */
public record McOption(@NotBlank String id, @NotBlank String text, boolean correct) {}

