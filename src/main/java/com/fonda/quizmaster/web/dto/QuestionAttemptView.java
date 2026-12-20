package com.fonda.quizmaster.web.dto;

/** Public, answer-free record of a team's attempt on a question. */
public record QuestionAttemptView(Long teamId, boolean correct) {}
