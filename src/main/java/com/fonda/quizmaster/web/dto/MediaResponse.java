package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.quiz.Media;
import com.fonda.quizmaster.quiz.MediaKind;
import com.fonda.quizmaster.quiz.MediaRole;

public record MediaResponse(
        Long id,
        int position,
        MediaKind kind,
        MediaRole role,
        String url) {

    public static MediaResponse from(Media media) {
        return new MediaResponse(
                media.getId(),
                media.getPosition(),
                media.getKind(),
                media.getRole(),
                "/media/" + media.getId());
    }
}
