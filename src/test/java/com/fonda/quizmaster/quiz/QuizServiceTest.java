package com.fonda.quizmaster.quiz;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.NotFoundException;
import com.fonda.quizmaster.web.dto.CategoryDetail;
import com.fonda.quizmaster.web.dto.CategoryRequest;
import com.fonda.quizmaster.web.dto.QuestionRequest;
import com.fonda.quizmaster.web.dto.QuestionResponse;
import com.fonda.quizmaster.web.dto.QuizDetail;
import com.fonda.quizmaster.web.dto.QuizRequest;
import com.fonda.quizmaster.web.dto.QuizSummary;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class QuizServiceTest {

    @Autowired QuizService service;
    @Autowired QuizRepository quizzes;
    @Autowired QuestionRepository questions;

    @BeforeEach
    void cleanDb() {
        quizzes.deleteAll();
    }

    @Test
    void createUpdateListAndDeleteQuiz() {
        QuizDetail created = service.createQuiz(
                new QuizRequest("Geo", "Capitals", QuestionKind.MULTIPLE_CHOICE, new QuizSettings(3)));
        assertThat(created.id()).isNotNull();
        assertThat(created.settings().defaultPoints()).isEqualTo(3);

        QuizDetail updated = service.updateQuiz(
                created.id(),
                new QuizRequest("World Geo", "Updated", QuestionKind.OPEN, new QuizSettings(5)));
        assertThat(updated.name()).isEqualTo("World Geo");
        assertThat(updated.type()).isEqualTo(QuestionKind.OPEN);
        assertThat(updated.settings().defaultPoints()).isEqualTo(5);

        List<QuizSummary> list = service.listQuizzes();
        assertThat(list).hasSize(1);
        assertThat(list.getFirst().questionCount()).isZero();

        service.deleteQuiz(created.id());
        assertThat(service.listQuizzes()).isEmpty();
        assertThatThrownBy(() -> service.getQuiz(created.id())).isInstanceOf(NotFoundException.class);
    }

    @Test
    void addQuestionsAppliesDefaultPointsAndSequentialPositions() {
        QuizDetail quiz = service.createQuiz(
                new QuizRequest("Geo", null, QuestionKind.MULTIPLE_CHOICE, new QuizSettings(2)));

        QuestionResponse q0 = service.addQuestion(quiz.id(), new QuestionRequest(
                "Capital of France?",
                null,
                "Paris is the capital.",
                List.of(new McOption("a", "Paris", true), new McOption("b", "Lyon", false)),
                null));
        QuestionResponse q1 = service.addQuestion(quiz.id(), new QuestionRequest(
                "Capital of Italy?",
                QuestionKind.OPEN,
                null,
                List.of(new McOption("a", "Rome", true)),
                5));

        assertThat(q0.position()).isEqualTo(0);
        assertThat(q0.points()).isEqualTo(2);
        assertThat(q1.position()).isEqualTo(1);
        assertThat(q1.points()).isEqualTo(5);

        assertThat(service.listQuizzes().getFirst().questionCount()).isEqualTo(2);
    }

    @Test
    void deleteMiddleQuestionRepacksPositions() {
        QuizDetail quiz = service.createQuiz(
                new QuizRequest("Math", null, QuestionKind.OPEN, null));
        QuestionResponse q0 = service.addQuestion(quiz.id(), new QuestionRequest("Q0", null, null, List.of(), null));
        QuestionResponse q1 = service.addQuestion(quiz.id(), new QuestionRequest("Q1", null, null, List.of(), null));
        QuestionResponse q2 = service.addQuestion(quiz.id(), new QuestionRequest("Q2", null, null, List.of(), null));

        service.deleteQuestion(q1.id());

        QuizDetail reloaded = service.getQuiz(quiz.id());
        assertThat(reloaded.questions()).extracting(QuestionResponse::id)
                .containsExactly(q0.id(), q2.id());
        assertThat(reloaded.questions()).extracting(QuestionResponse::position)
                .containsExactly(0, 1);
    }

    @Test
    void reorderValidAndInvalid() {
        QuizDetail quiz = service.createQuiz(
                new QuizRequest("History", null, QuestionKind.OPEN, null));
        QuestionResponse q0 = service.addQuestion(quiz.id(), new QuestionRequest("Q0", null, null, List.of(), null));
        QuestionResponse q1 = service.addQuestion(quiz.id(), new QuestionRequest("Q1", null, null, List.of(), null));
        QuestionResponse q2 = service.addQuestion(quiz.id(), new QuestionRequest("Q2", null, null, List.of(), null));

        QuizDetail reordered = service.reorder(quiz.id(), List.of(q2.id(), q0.id(), q1.id()));
        assertThat(reordered.questions()).extracting(QuestionResponse::id)
                .containsExactly(q2.id(), q0.id(), q1.id());
        assertThat(reordered.questions()).extracting(QuestionResponse::position)
                .containsExactly(0, 1, 2);

        QuizDetail reloaded = service.getQuiz(quiz.id());
        assertThat(reloaded.questions()).extracting(QuestionResponse::id)
                .containsExactly(q2.id(), q0.id(), q1.id());

        // Missing id
        assertThatThrownBy(() -> service.reorder(quiz.id(), List.of(q0.id(), q1.id())))
                .isInstanceOf(BadRequestException.class);
        // Duplicate id
        assertThatThrownBy(() -> service.reorder(quiz.id(), List.of(q0.id(), q0.id(), q1.id())))
                .isInstanceOf(BadRequestException.class);
        // Extra unknown id
        assertThatThrownBy(() -> service.reorder(quiz.id(), List.of(q0.id(), q1.id(), 99999L)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void updateQuestionAndRejectDuplicateOptionIds() {
        QuizDetail quiz = service.createQuiz(
                new QuizRequest("Science", null, QuestionKind.MULTIPLE_CHOICE, new QuizSettings(2)));
        QuestionResponse q = service.addQuestion(quiz.id(), new QuestionRequest(
                "H2O?", null, null, List.of(new McOption("a", "Water", true)), null));

        QuestionResponse updated = service.updateQuestion(q.id(), new QuestionRequest(
                "What is H2O?",
                QuestionKind.OPEN,
                "Chemical formula",
                List.of(new McOption("a", "Water", true), new McOption("b", "H2O", true)),
                4));
        assertThat(updated.text()).isEqualTo("What is H2O?");
        assertThat(updated.type()).isEqualTo(QuestionKind.OPEN);
        assertThat(updated.points()).isEqualTo(4);
        assertThat(updated.options()).hasSize(2);

        assertThatThrownBy(() -> service.addQuestion(quiz.id(), new QuestionRequest(
                "Dup",
                null,
                null,
                List.of(new McOption("a", "One", true), new McOption("a", "Two", false)),
                null)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void deleteQuizCascadesToQuestions() {
        QuizDetail quiz = service.createQuiz(
                new QuizRequest("Temp", null, QuestionKind.OPEN, null));
        service.addQuestion(quiz.id(), new QuestionRequest("Q1", null, null, List.of(), null));
        service.addQuestion(quiz.id(), new QuestionRequest("Q2", null, null, List.of(), null));
        assertThat(questions.count()).isEqualTo(2);

        service.deleteQuiz(quiz.id());
        assertThat(questions.count()).isZero();
    }

    @Test
    void categoryLifecycleReorderAndCategoryQuestions() {
        QuizDetail quiz = service.createQuiz(
                new QuizRequest("Pub Quiz", null, QuestionKind.MULTIPLE_CHOICE, null));
        CategoryDetail c0 = service.addCategory(
                quiz.id(), new CategoryRequest("Science", null, QuestionKind.MULTIPLE_CHOICE, 2));
        CategoryDetail c1 = service.addCategory(
                quiz.id(), new CategoryRequest("History", "Dates", QuestionKind.OPEN, 3));

        assertThat(c0.position()).isEqualTo(0);
        assertThat(c1.position()).isEqualTo(1);

        CategoryDetail updated = service.updateCategory(
                c1.id(), new CategoryRequest("World History", "Updated", QuestionKind.MULTIPLE_CHOICE, 5));
        assertThat(updated.name()).isEqualTo("World History");
        assertThat(updated.defaultPoints()).isEqualTo(5);

        QuizDetail reordered = service.reorderCategories(quiz.id(), List.of(c1.id(), c0.id()));
        assertThat(reordered.categories()).extracting(CategoryDetail::id).containsExactly(c1.id(), c0.id());

        QuestionResponse q0 = service.addQuestionToCategory(
                c0.id(), new QuestionRequest("Q0", null, null, List.of(), null));
        QuestionResponse q1 = service.addQuestionToCategory(
                c0.id(), new QuestionRequest("Q1", null, null, List.of(), 10));
        assertThat(q0.points()).isEqualTo(2);
        assertThat(q1.points()).isEqualTo(10);

        CategoryDetail reorderedQs = service.reorderCategoryQuestions(c0.id(), List.of(q1.id(), q0.id()));
        assertThat(reorderedQs.questions()).extracting(QuestionResponse::id).containsExactly(q1.id(), q0.id());

        service.deleteCategory(c0.id());
        QuizDetail afterDelete = service.getQuiz(quiz.id());
        assertThat(afterDelete.categories()).extracting(CategoryDetail::id).containsExactly(c1.id());
        assertThat(afterDelete.categories().getFirst().position()).isEqualTo(0);
    }
}
