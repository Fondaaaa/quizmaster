package com.fonda.quizmaster.types;

import com.fonda.quizmaster.quiz.MediaKind;
import com.fonda.quizmaster.quiz.MediaRole;
import com.fonda.quizmaster.quiz.QuestionKind;
import java.util.List;

/** Server-built view of a question for either players or the master. */
public record QuestionView(
        Long id,
        QuestionKind type,
        String text,
        int points,
        List<MediaItem> media,
        String explanation,
        Data data) {

    public QuestionView {
        media = media == null ? List.of() : List.copyOf(media);
    }

    public record MediaItem(Long id, MediaKind kind, MediaRole role, String url) {}

    /** Marker interface for type-specific question view payloads. */
    public interface Data {}
}
