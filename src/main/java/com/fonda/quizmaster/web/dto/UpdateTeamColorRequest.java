package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.game.TeamColor;
import jakarta.validation.constraints.NotNull;

public record UpdateTeamColorRequest(@NotNull TeamColor color) {}
