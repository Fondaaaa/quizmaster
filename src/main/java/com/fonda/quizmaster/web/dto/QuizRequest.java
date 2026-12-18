package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.QuizSettings;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

public record QuizRequest(
        @NotBlank String name,
        String description,
        @Valid QuizSettings settings) {}
