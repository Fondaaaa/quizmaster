package com.fonda.quizmaster.game;

/** One team's turn outcome on a question (wrong try or correct reveal). */
public record QuestionAttempt(Long teamId, boolean correct) {}
