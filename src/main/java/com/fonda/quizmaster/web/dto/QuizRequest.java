package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.quiz.QuizSettings;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record QuizRequest(
        @NotBlank String name,
        String description,
        @NotNull QuestionKind type,
        @Valid QuizSettings settings) {}
