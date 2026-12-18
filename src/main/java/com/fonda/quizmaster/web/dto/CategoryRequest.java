package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.QuestionKind;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CategoryRequest(
        @NotBlank String name,
        String description,
        @NotNull QuestionKind type,
        @Min(1) Integer defaultPoints) {}
