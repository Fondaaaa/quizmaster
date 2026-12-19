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
        Quiz quiz = new Quiz("Geo", "Capitals");
        quiz.setSettings(new QuizSettings(
                List.of(100, 200, 300),
                2,
                new UnlockRule(3, UnlockConditionKind.POSITIONS_CLEARED, 2)));
        Category europe = new Category("Europe", "European capitals", QuestionKind.MULTIPLE_CHOICE, 2);
        europe.setPosition(0);

        Question mc = new Question("Capital of France?", null,
                List.of(new McOption("a", "Paris", true), new McOption("b", "Rome", false)));
        mc.setPosition(0);
        mc.addMedia(new Media(MediaKind.IMAGE, MediaRole.QUESTION, "abc.png"));
        europe.addQuestion(mc);

        Question open = new Question("Capital of Italy?", QuestionKind.OPEN, List.of(new McOption("a", "Rome", true)));
        open.setPosition(1);
        open.setExplanation("Since 1871");
        europe.addQuestion(open);

        quiz.addCategory(europe);
        return quiz;
    }

    @Test
    void roundTripsQuizCategoriesQuestionsOptionsAndMedia() {
        Long id = quizzes.saveAndFlush(sample()).getId();
        em.clear();

        Quiz loaded = quizzes.findById(id).orElseThrow();
        assertThat(loaded.getSettings().pointScale()).containsExactly(100, 200, 300);
        assertThat(loaded.getSettings().maxTries()).isEqualTo(2);
        assertThat(loaded.getSettings().unlockRule())
                .isEqualTo(new UnlockRule(3, UnlockConditionKind.POSITIONS_CLEARED, 2));
        assertThat(loaded.getCreatedAt()).isNotNull();
        assertThat(loaded.getCategories()).hasSize(1);

        Category cat = loaded.getCategories().getFirst();
        assertThat(cat.getName()).isEqualTo("Europe");
        assertThat(cat.getType()).isEqualTo(QuestionKind.MULTIPLE_CHOICE);
        assertThat(cat.getDefaultPoints()).isEqualTo(2);
        assertThat(cat.getQuestions()).extracting(Question::getText)
                .containsExactly("Capital of France?", "Capital of Italy?");

        Question mc = cat.getQuestions().get(0);
        assertThat(mc.getType()).isNull();
        assertThat(mc.getOptions()).containsExactly(new McOption("a", "Paris", true), new McOption("b", "Rome", false));
        assertThat(mc.getMedia()).extracting(Media::getPath).containsExactly("abc.png");
        assertThat(cat.getQuestions().get(1).getType()).isEqualTo(QuestionKind.OPEN);
        assertThat(cat.getQuestions().get(1).getExplanation()).isEqualTo("Since 1871");
    }

    @Test
    void deleteCascadesToCategoriesQuestionsAndMedia() {
        Long id = quizzes.saveAndFlush(sample()).getId();
        em.clear();

        quizzes.deleteById(id);
        quizzes.flush();

        assertThat(em.createQuery("select count(c) from Category c", Long.class).getSingleResult()).isZero();
        assertThat(em.createQuery("select count(q) from Question q", Long.class).getSingleResult()).isZero();
        assertThat(em.createQuery("select count(m) from Media m", Long.class).getSingleResult()).isZero();
    }
}
