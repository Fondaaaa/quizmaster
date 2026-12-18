package com.fonda.quizmaster.quiz;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record QuizSettings(
        List<@NotNull @Min(1) Integer> pointScale,
        boolean strictShape) {

    public QuizSettings {
        pointScale = pointScale == null ? List.of() : List.copyOf(pointScale);
        if (pointScale.isEmpty()) {
            strictShape = false;
        }
    }

    public static QuizSettings defaults() {
        return new QuizSettings(List.of(), false);
    }
}
