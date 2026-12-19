package com.fonda.quizmaster.web.dto;

import jakarta.validation.constraints.NotNull;

public record SetTurnRequest(@NotNull Long teamId) {}
