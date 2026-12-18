package com.fonda.quizmaster.web.dto;

/** Safe, answer-free representation of one tile on the category board. */
public record BoardTileView(
        Long questionId,
        int position,
        int points,
        boolean played) {}
