package com.fonda.quizmaster.quiz;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;

/** Portable manifest written to {@code quiz.json} inside an exported quiz ZIP archive. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record QuizExportBundle(
        int schemaVersion,
        Instant exportedAt,
        @NotNull @Valid ExportedQuiz quiz) {

    public static final int CURRENT_SCHEMA_VERSION = 1;

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ExportedQuiz(
            @NotBlank String name,
            String description,
            @Valid QuizSettings settings,
            List<@NotNull @Valid ExportedCategory> categories) {

        public ExportedQuiz {
            categories = categories == null ? List.of() : List.copyOf(categories);
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ExportedCategory(
            @NotBlank String name,
            String description,
            @NotNull QuestionKind type,
            @Min(1) Integer defaultPoints,
            List<@NotNull @Valid ExportedQuestion> questions) {

        public ExportedCategory {
            questions = questions == null ? List.of() : List.copyOf(questions);
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ExportedQuestion(
            QuestionKind type,
            @NotBlank String text,
            String explanation,
            List<@NotNull @Valid McOption> options,
            @Min(0) Integer points,
            List<@NotNull @Valid ExportedMedia> media) {

        public ExportedQuestion {
            options = options == null ? List.of() : List.copyOf(options);
            media = media == null ? List.of() : List.copyOf(media);
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ExportedMedia(
            MediaKind kind,
            MediaRole role,
            @NotBlank String file) {}
}
