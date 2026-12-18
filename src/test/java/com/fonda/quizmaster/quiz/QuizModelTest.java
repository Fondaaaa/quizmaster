package com.fonda.quizmaster.quiz;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.persistence.EntityManager;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class QuizModelTest {

    @Autowired QuizRepository quizzes;
    @Autowired EntityManager em;

    private Quiz sample() {
        Quiz quiz = new Quiz("Geo", "Capitals", QuestionKind.MULTIPLE_CHOICE);
        quiz.setSettings(new QuizSettings(2));

        Question mc = new Question("Capital of France?", null,
                List.of(new McOption("a", "Paris", true), new McOption("b", "Rome", false)));
        mc.setPosition(0);
        mc.addMedia(new Media(MediaKind.IMAGE, MediaRole.QUESTION, "abc.png"));
        quiz.addQuestion(mc);

        Question open = new Question("Capital of Italy?", QuestionKind.OPEN, List.of(new McOption("a", "Rome", true)));
        open.setPosition(1);
        open.setExplanation("Since 1871");
        quiz.addQuestion(open);
        return quiz;
    }

    @Test
    void roundTripsQuizQuestionsOptionsAndMedia() {
        Long id = quizzes.saveAndFlush(sample()).getId();
        em.clear();

        Quiz loaded = quizzes.findById(id).orElseThrow();
        assertThat(loaded.getSettings().defaultPoints()).isEqualTo(2);
        assertThat(loaded.getCreatedAt()).isNotNull();
        assertThat(loaded.getQuestions()).extracting(Question::getText)
                .containsExactly("Capital of France?", "Capital of Italy?");

        Question mc = loaded.getQuestions().get(0);
        assertThat(mc.getType()).isNull();
        assertThat(mc.getOptions()).containsExactly(new McOption("a", "Paris", true), new McOption("b", "Rome", false));
        assertThat(mc.getMedia()).extracting(Media::getPath).containsExactly("abc.png");
        assertThat(loaded.getQuestions().get(1).getType()).isEqualTo(QuestionKind.OPEN);
        assertThat(loaded.getQuestions().get(1).getExplanation()).isEqualTo("Since 1871");
    }

    @Test
    void deleteCascadesToQuestionsAndMedia() {
        Long id = quizzes.saveAndFlush(sample()).getId();
        em.clear();

        quizzes.deleteById(id);
        quizzes.flush();

        assertThat(em.createQuery("select count(q) from Question q", Long.class).getSingleResult()).isZero();
        assertThat(em.createQuery("select count(m) from Media m", Long.class).getSingleResult()).isZero();
    }

    @Test
    void roundTripsCategoriesAndCascadesDelete() {
        Quiz quiz = new Quiz("Trivia", "By category", QuestionKind.MULTIPLE_CHOICE);
        Category science = new Category("Science", "Physics & Chem", QuestionKind.OPEN, 3);
        science.setPosition(0);
        Question q = new Question("H2O?", null, List.of(new McOption("a", "Water", true)));
        q.setPosition(0);
        science.addQuestion(q);
        quiz.addCategory(science);

        Long id = quizzes.saveAndFlush(quiz).getId();
        em.clear();

        Quiz loaded = quizzes.findById(id).orElseThrow();
        assertThat(loaded.getCategories()).hasSize(1);
        Category loadedCat = loaded.getCategories().getFirst();
        assertThat(loadedCat.getName()).isEqualTo("Science");
        assertThat(loadedCat.getType()).isEqualTo(QuestionKind.OPEN);
        assertThat(loadedCat.getDefaultPoints()).isEqualTo(3);
        assertThat(loadedCat.getQuestions()).extracting(Question::getText).containsExactly("H2O?");

        quizzes.deleteById(id);
        quizzes.flush();
        assertThat(em.createQuery("select count(c) from Category c", Long.class).getSingleResult()).isZero();
        assertThat(em.createQuery("select count(q) from Question q", Long.class).getSingleResult()).isZero();
    }
}
