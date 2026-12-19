package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.types.QuestionView;

/** Safe, server-built player view of an opened question (revealed or unrevealed). */
public record PlayerQuestionDetail(
        Long questionId,
        String categoryName,
        QuestionView question,
        int tries,
        Integer maxTries,
        boolean revealed,
        boolean exhausted) {}
