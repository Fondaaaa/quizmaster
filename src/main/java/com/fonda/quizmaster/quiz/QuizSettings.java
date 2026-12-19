package com.fonda.quizmaster.quiz;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record QuizSettings(
        List<@NotNull @Min(1) Integer> pointScale,
        @Min(1) Integer maxTries,
        @Valid UnlockRule unlockRule) {

    public QuizSettings {
        pointScale = pointScale == null ? List.of() : List.copyOf(pointScale);
    }

    public QuizSettings(List<Integer> pointScale) {
        this(pointScale, null, null);
    }

    public boolean hasPointScale() {
        return !pointScale.isEmpty();
    }

    public static QuizSettings defaults() {
        return new QuizSettings(List.of(), null, null);
    }
}
