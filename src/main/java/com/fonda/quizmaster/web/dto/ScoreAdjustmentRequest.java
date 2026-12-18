package com.fonda.quizmaster.web.dto;

import jakarta.validation.constraints.NotNull;

public record ScoreAdjustmentRequest(
        @NotNull Long teamId,
        @NotNull Integer delta,
        String reason,
        Long questionId) {}
