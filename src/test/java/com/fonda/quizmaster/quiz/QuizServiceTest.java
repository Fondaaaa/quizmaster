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
    @Autowired CategoryRepository categories;
    @Autowired QuestionRepository questions;

    @BeforeEach
    void cleanDb() {
        quizzes.deleteAll();
    }

    @Test
    void createUpdateListAndDeleteQuiz() {
        QuizDetail created = service.createQuiz(new QuizRequest("Geo", "Capitals", null));
        assertThat(created.id()).isNotNull();

        QuizDetail updated = service.updateQuiz(created.id(), new QuizRequest("World Geo", "Updated", null));
        assertThat(updated.name()).isEqualTo("World Geo");

        List<QuizSummary> list = service.listQuizzes();
        assertThat(list).hasSize(1);
        assertThat(list.getFirst().categoryCount()).isZero();
        assertThat(list.getFirst().questionCount()).isZero();

        service.deleteQuiz(created.id());
        assertThat(service.listQuizzes()).isEmpty();
        assertThatThrownBy(() -> service.getQuiz(created.id())).isInstanceOf(NotFoundException.class);
    }

    @Test
    void categoryLifecycleReorderAndCategoryQuestions() {
        QuizDetail quiz = service.createQuiz(new QuizRequest("Pub Quiz", null, null));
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

    @Test
    void deleteMiddleQuestionRepacksPositions() {
        QuizDetail quiz = service.createQuiz(new QuizRequest("Math", null, null));
        CategoryDetail cat = service.addCategory(quiz.id(), new CategoryRequest("Algebra", null, QuestionKind.OPEN, 1));
        QuestionResponse q0 = service.addQuestionToCategory(cat.id(), new QuestionRequest("Q0", null, null, List.of(), null));
        QuestionResponse q1 = service.addQuestionToCategory(cat.id(), new QuestionRequest("Q1", null, null, List.of(), null));
        QuestionResponse q2 = service.addQuestionToCategory(cat.id(), new QuestionRequest("Q2", null, null, List.of(), null));

        service.deleteQuestion(q1.id());

        List<QuestionResponse> remaining = service.getQuiz(quiz.id()).categories().getFirst().questions();
        assertThat(remaining).extracting(QuestionResponse::id).containsExactly(q0.id(), q2.id());
        assertThat(remaining).extracting(QuestionResponse::position).containsExactly(0, 1);
    }

    @Test
    void updateQuestionAndRejectDuplicateOptionIds() {
        QuizDetail quiz = service.createQuiz(new QuizRequest("Science", null, null));
        CategoryDetail cat = service.addCategory(quiz.id(), new CategoryRequest("Chem", null, QuestionKind.MULTIPLE_CHOICE, 2));
        QuestionResponse q = service.addQuestionToCategory(cat.id(), new QuestionRequest(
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

        assertThatThrownBy(() -> service.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Dup",
                null,
                null,
                List.of(new McOption("a", "One", true), new McOption("a", "Two", false)),
                null)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void deleteQuizCascadesToCategoriesAndQuestions() {
        QuizDetail quiz = service.createQuiz(new QuizRequest("Temp", null, null));
        CategoryDetail cat = service.addCategory(quiz.id(), new CategoryRequest("C1", null, QuestionKind.OPEN, 1));
        service.addQuestionToCategory(cat.id(), new QuestionRequest("Q1", null, null, List.of(), null));
        service.addQuestionToCategory(cat.id(), new QuestionRequest("Q2", null, null, List.of(), null));
        assertThat(categories.count()).isEqualTo(1);
        assertThat(questions.count()).isEqualTo(2);

        service.deleteQuiz(quiz.id());
        assertThat(categories.count()).isZero();
        assertThat(questions.count()).isZero();
    }

    @Test
    void pointScaleSoftFallbackAndStrictEnforcement() {
        QuizDetail quiz = service.createQuiz(
                new QuizRequest("Jeopardy", null, new QuizSettings(List.of(100, 200), false)));
        CategoryDetail cat = service.addCategory(
                quiz.id(), new CategoryRequest("Movies", null, QuestionKind.OPEN, 50));

        QuestionResponse q0 = service.addQuestionToCategory(cat.id(), new QuestionRequest("Q1", null, null, List.of(), null));
        QuestionResponse q1 = service.addQuestionToCategory(cat.id(), new QuestionRequest("Q2", null, null, List.of(), null));
        QuestionResponse q2 = service.addQuestionToCategory(cat.id(), new QuestionRequest("Q3", null, null, List.of(), null));

        assertThat(q0.points()).isEqualTo(100);
        assertThat(q1.points()).isEqualTo(200);
        assertThat(q2.points()).isEqualTo(50);

        // Cannot turn on strictShape while category has 3 > 2 questions
        assertThatThrownBy(() -> service.updateQuiz(
                quiz.id(), new QuizRequest("Jeopardy", null, new QuizSettings(List.of(100, 200), true))))
                .isInstanceOf(BadRequestException.class);

        // Remove extra question, turn on strictShape, then adding a 3rd question is rejected
        service.deleteQuestion(q2.id());
        QuizDetail strict = service.updateQuiz(
                quiz.id(), new QuizRequest("Jeopardy", null, new QuizSettings(List.of(100, 200), true)));
        assertThat(strict.settings().strictShape()).isTrue();

        assertThatThrownBy(() -> service.addQuestionToCategory(
                cat.id(), new QuestionRequest("Q3", null, null, List.of(), null)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void lockedPointScaleSyncsAndEnforcesPointsAcrossOperations() {
        QuizDetail quiz = service.createQuiz(
                new QuizRequest("Locked", null, new QuizSettings(List.of(100, 200, 300), false)));
        CategoryDetail cat = service.addCategory(
                quiz.id(), new CategoryRequest("Trivia", null, QuestionKind.OPEN, 50));

        // Add with custom points while soft
        QuestionResponse q0 = service.addQuestionToCategory(
                cat.id(), new QuestionRequest("Q1", null, null, List.of(), 77));
        QuestionResponse q1 = service.addQuestionToCategory(
                cat.id(), new QuestionRequest("Q2", null, null, List.of(), 88));
        assertThat(q0.points()).isEqualTo(77);
        assertThat(q1.points()).isEqualTo(88);

        // Enabling strictShape syncs existing questions to the pointScale
        QuizDetail locked = service.updateQuiz(
                quiz.id(), new QuizRequest("Locked", null, new QuizSettings(List.of(100, 200, 300), true)));
        assertThat(locked.categories().getFirst().questions())
                .extracting(QuestionResponse::points)
                .containsExactly(100, 200);

        // Adding with custom points while locked uses the slot value
        QuestionResponse q2 = service.addQuestionToCategory(
                cat.id(), new QuestionRequest("Q3", null, null, List.of(), 999));
        assertThat(q2.points()).isEqualTo(300);

        // Updating with custom points while locked keeps the slot value
        QuestionResponse updatedQ1 = service.updateQuestion(
                q1.id(), new QuestionRequest("Q2 edited", null, null, List.of(), 555));
        assertThat(updatedQ1.points()).isEqualTo(200);

        // Reordering re-syncs points to new positions
        CategoryDetail reordered = service.reorderCategoryQuestions(
                cat.id(), List.of(q2.id(), q0.id(), q1.id()));
        assertThat(reordered.questions()).extracting(QuestionResponse::id)
                .containsExactly(q2.id(), q0.id(), q1.id());
        assertThat(reordered.questions()).extracting(QuestionResponse::points)
                .containsExactly(100, 200, 300);

        // Deleting first question repacks positions and re-syncs points
        service.deleteQuestion(q2.id());
        List<QuestionResponse> remaining = service.getQuiz(quiz.id()).categories().getFirst().questions();
        assertThat(remaining).extracting(QuestionResponse::id).containsExactly(q0.id(), q1.id());
        assertThat(remaining).extracting(QuestionResponse::points).containsExactly(100, 200);
    }
}
