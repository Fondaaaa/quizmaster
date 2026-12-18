package com.fonda.quizmaster.types;

import static org.assertj.core.api.Assertions.assertThat;

import com.fonda.quizmaster.game.MediaRef;
import com.fonda.quizmaster.game.QuestionSnapshot;
import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.MediaKind;
import com.fonda.quizmaster.quiz.MediaRole;
import com.fonda.quizmaster.quiz.QuestionKind;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class MultipleChoiceTypeTest {

    private final MultipleChoiceType type = new MultipleChoiceType();
    private final JsonMapper mapper = JsonMapper.builder().build();

    private QuestionSnapshot sampleQuestion() {
        return new QuestionSnapshot(
                10L,
                0,
                QuestionKind.MULTIPLE_CHOICE,
                "Capital of France?",
                "Paris has been the capital since 987.",
                List.of(
                        new McOption("a", "Paris", true),
                        new McOption("b", "Lyon", false)),
                2,
                List.of(
                        new MediaRef(101L, 0, MediaKind.IMAGE, MediaRole.QUESTION),
                        new MediaRef(102L, 1, MediaKind.IMAGE, MediaRole.ANSWER)));
    }

    @Test
    void playerViewBeforeRevealHidesCorrectExplanationAndAnswerMedia() {
        QuestionView view = type.buildPlayerView(sampleQuestion(), new PlayerViewContext(false, 7L));

        assertThat(view.id()).isEqualTo(10L);
        assertThat(view.type()).isEqualTo(QuestionKind.MULTIPLE_CHOICE);
        assertThat(view.text()).isEqualTo("Capital of France?");
        assertThat(view.points()).isEqualTo(2);
        assertThat(view.explanation()).isNull();
        assertThat(view.media()).containsExactly(
                new QuestionView.MediaItem(101L, MediaKind.IMAGE, MediaRole.QUESTION, "/api/games/7/media/101"));
        assertThat(view.data()).isEqualTo(new MultipleChoiceType.PlayerData(List.of(
                new MultipleChoiceType.PlayerOption("a", "Paris"),
                new MultipleChoiceType.PlayerOption("b", "Lyon"))));

        String json = mapper.writeValueAsString(view);
        assertThat(json).doesNotContain("correct");
        assertThat(json).doesNotContain("since 987");
        assertThat(json).doesNotContain("102");
    }

    @Test
    void playerViewOnRevealExposesCorrectExplanationAndAnswerMedia() {
        QuestionView view = type.buildPlayerView(sampleQuestion(), new PlayerViewContext(true, 7L));

        assertThat(view.explanation()).isEqualTo("Paris has been the capital since 987.");
        assertThat(view.media()).containsExactly(
                new QuestionView.MediaItem(101L, MediaKind.IMAGE, MediaRole.QUESTION, "/api/games/7/media/101"),
                new QuestionView.MediaItem(102L, MediaKind.IMAGE, MediaRole.ANSWER, "/api/games/7/media/102"));
        assertThat(view.data()).isEqualTo(new MultipleChoiceType.RevealedData(List.of(
                new McOption("a", "Paris", true),
                new McOption("b", "Lyon", false))));
    }

    @Test
    void masterViewExposesEverythingWithMasterMediaUrls() {
        QuestionView view = type.buildMasterView(sampleQuestion());

        assertThat(view.explanation()).isEqualTo("Paris has been the capital since 987.");
        assertThat(view.media()).containsExactly(
                new QuestionView.MediaItem(101L, MediaKind.IMAGE, MediaRole.QUESTION, "/media/101"),
                new QuestionView.MediaItem(102L, MediaKind.IMAGE, MediaRole.ANSWER, "/media/102"));
        assertThat(view.data()).isEqualTo(new MultipleChoiceType.RevealedData(List.of(
                new McOption("a", "Paris", true),
                new McOption("b", "Lyon", false))));
    }
}
