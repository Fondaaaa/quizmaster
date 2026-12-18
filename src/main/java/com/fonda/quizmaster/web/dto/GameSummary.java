package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.game.GameMode;
import com.fonda.quizmaster.game.GameStatus;
import java.time.Instant;

public record GameSummary(
        Long id,
        String quizName,
        GameStatus status,
        GameMode mode,
        int teamCount,
        Instant createdAt) {}
