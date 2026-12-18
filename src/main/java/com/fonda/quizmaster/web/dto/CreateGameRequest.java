package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.game.GameMode;
import jakarta.validation.constraints.NotNull;

public record CreateGameRequest(@NotNull Long quizId, @NotNull GameMode mode) {}
