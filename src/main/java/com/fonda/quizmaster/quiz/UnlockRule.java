package com.fonda.quizmaster.quiz;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Locks board tiles at 1-based position {@code >= fromPosition} until the condition is met.
 * For {@link UnlockConditionKind#POSITIONS_CLEARED}, {@code threshold} is the 1-based max position
 * that must be closed across all categories (e.g. {@code threshold = 2} requires all 1st and 2nd
 * position questions to be closed).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record UnlockRule(
        @NotNull @Min(1) Integer fromPosition,
        @NotNull UnlockConditionKind kind,
        @NotNull @Min(1) Integer threshold) {}
