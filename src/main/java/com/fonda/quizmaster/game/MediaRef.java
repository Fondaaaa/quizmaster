package com.fonda.quizmaster.game;

import com.fonda.quizmaster.quiz.Media;
import com.fonda.quizmaster.quiz.MediaKind;
import com.fonda.quizmaster.quiz.MediaRole;

/** Immutable snapshot of a question's media item (never exposes filesystem path). */
public record MediaRef(Long id, int position, MediaKind kind, MediaRole role) {

    public static MediaRef from(Media media) {
        return new MediaRef(media.getId(), media.getPosition(), media.getKind(), media.getRole());
    }
}
