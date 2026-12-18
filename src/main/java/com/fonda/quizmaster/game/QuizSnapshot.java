package com.fonda.quizmaster.game;

import com.fonda.quizmaster.quiz.Quiz;
import com.fonda.quizmaster.quiz.QuizSettings;
import java.util.List;
import java.util.Optional;

/** Immutable snapshot of a quiz captured in GAME_CREATED so live games and replay never drift. */
public record QuizSnapshot(
        Long quizId,
        String name,
        String description,
        QuizSettings settings,
        List<CategorySnapshot> categories) {

    public QuizSnapshot {
        settings = settings == null ? QuizSettings.defaults() : settings;
        categories = categories == null ? List.of() : List.copyOf(categories);
    }

    public List<QuestionSnapshot> allQuestions() {
        return categories.stream()
                .flatMap(c -> c.questions().stream())
                .toList();
    }

    public Optional<CategorySnapshot> findCategoryForQuestion(Long questionId) {
        if (questionId == null) {
            return Optional.empty();
        }
        return categories.stream()
                .filter(c -> c.questions().stream().anyMatch(q -> q.id().equals(questionId)))
                .findFirst();
    }

    public Optional<QuestionSnapshot> findQuestion(Long questionId) {
        if (questionId == null) {
            return Optional.empty();
        }
        return categories.stream()
                .flatMap(c -> c.questions().stream())
                .filter(q -> q.id().equals(questionId))
                .findFirst();
    }

    public static QuizSnapshot from(Quiz quiz) {
        List<CategorySnapshot> categorySnapshots = quiz.getCategories().stream()
                .map(CategorySnapshot::from)
                .toList();
        return new QuizSnapshot(
                quiz.getId(),
                quiz.getName(),
                quiz.getDescription(),
                quiz.getSettings(),
                categorySnapshots);
    }
}
