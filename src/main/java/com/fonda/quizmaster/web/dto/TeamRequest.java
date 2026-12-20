package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.game.TeamColor;
import jakarta.validation.constraints.NotBlank;

public record TeamRequest(@NotBlank String name, TeamColor color) {
    public TeamRequest(String name) {
        this(name, null);
    }
}
