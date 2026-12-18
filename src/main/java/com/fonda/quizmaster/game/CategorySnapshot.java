package com.fonda.quizmaster.game;

import com.fonda.quizmaster.quiz.Category;
import java.util.List;

/** Immutable snapshot of a category captured in GAME_CREATED. */
public record CategorySnapshot(
        Long id,
        int position,
        String name,
        String description,
        List<QuestionSnapshot> questions) {

    public CategorySnapshot {
        questions = questions == null ? List.of() : List.copyOf(questions);
    }

    public static CategorySnapshot from(Category category) {
        List<QuestionSnapshot> questionSnapshots = category.getQuestions().stream()
                .map(q -> QuestionSnapshot.from(q, category.getType()))
                .toList();
        return new CategorySnapshot(
                category.getId(),
                category.getPosition(),
                category.getName(),
                category.getDescription(),
                questionSnapshots);
    }
}
