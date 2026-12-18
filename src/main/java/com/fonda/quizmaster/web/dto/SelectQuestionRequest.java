package com.fonda.quizmaster.web.dto;

import jakarta.validation.constraints.NotNull;

public record SelectQuestionRequest(@NotNull Long questionId) {}
