package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.QuestionKind;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;

/**
 * Type-specific rules (such as requiring at least one correct option for MULTIPLE_CHOICE)
 * are deliberately not enforced here; those arrive with the QuestionType plugins in step 3.
 */
public record QuestionRequest(
        @NotBlank String text,
        QuestionKind type,
        String explanation,
        List<@NotNull @Valid McOption> options,
        @Min(0) Integer points) {}
