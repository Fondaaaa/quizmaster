package com.fonda.quizmaster.game;

import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.quiz.Quiz;
import com.fonda.quizmaster.quiz.QuizSettings;
import java.util.List;

/** Immutable snapshot of a quiz captured in GAME_CREATED so live games and replay never drift. */
public record QuizSnapshot(
        Long quizId,
        String name,
        String description,
        QuestionKind type,
        QuizSettings settings,
        List<QuestionSnapshot> questions) {

    public QuizSnapshot {
        settings = settings == null ? QuizSettings.defaults() : settings;
        questions = questions == null ? List.of() : List.copyOf(questions);
    }

    public static QuizSnapshot from(Quiz quiz) {
        List<QuestionSnapshot> questionSnapshots = quiz.getCategories().stream()
                .flatMap(c -> c.getQuestions().stream()
                        .map(q -> QuestionSnapshot.from(q, c.getType())))
                .toList();
        QuestionKind fallbackType = quiz.getCategories().isEmpty()
                ? QuestionKind.MULTIPLE_CHOICE
                : quiz.getCategories().getFirst().getType();
        return new QuizSnapshot(
                quiz.getId(),
                quiz.getName(),
                quiz.getDescription(),
                fallbackType,
                quiz.getSettings(),
                questionSnapshots);
    }
}
