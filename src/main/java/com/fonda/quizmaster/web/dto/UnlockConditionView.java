package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.UnlockConditionKind;

/** Structured unlock requirement for a locked board tile so clients can localize the hint. */
public record UnlockConditionView(UnlockConditionKind kind, int threshold) {}
