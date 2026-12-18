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

class OpenTypeTest {

    private final OpenType type = new OpenType();
    private final JsonMapper mapper = JsonMapper.builder().build();

    private QuestionSnapshot sampleQuestion() {
        return new QuestionSnapshot(
                20L,
                0,
                QuestionKind.OPEN,
                "Who painted the Mona Lisa?",
                "Completed around 1503.",
                List.of(
                        new McOption("a", "Leonardo da Vinci", true),
                        new McOption("b", "Da Vinci", true)),
                3,
                List.of(
                        new MediaRef(201L, 0, MediaKind.IMAGE, MediaRole.QUESTION),
                        new MediaRef(202L, 1, MediaKind.IMAGE, MediaRole.ANSWER)));
    }

    @Test
    void playerViewBeforeRevealHidesAnswersExplanationAndAnswerMedia() {
        QuestionView view = type.buildPlayerView(sampleQuestion(), new PlayerViewContext(false, 9L));

        assertThat(view.id()).isEqualTo(20L);
        assertThat(view.type()).isEqualTo(QuestionKind.OPEN);
        assertThat(view.text()).isEqualTo("Who painted the Mona Lisa?");
        assertThat(view.points()).isEqualTo(3);
        assertThat(view.explanation()).isNull();
        assertThat(view.data()).isNull();
        assertThat(view.media()).containsExactly(
                new QuestionView.MediaItem(201L, MediaKind.IMAGE, MediaRole.QUESTION, "/api/games/9/media/201"));

        String json = mapper.writeValueAsString(view);
        assertThat(json).doesNotContain("Leonardo");
        assertThat(json).doesNotContain("Vinci");
        assertThat(json).doesNotContain("1503");
        assertThat(json).doesNotContain("202");
    }

    @Test
    void playerViewOnRevealExposesAnswersExplanationAndAnswerMedia() {
        QuestionView view = type.buildPlayerView(sampleQuestion(), new PlayerViewContext(true, 9L));

        assertThat(view.explanation()).isEqualTo("Completed around 1503.");
        assertThat(view.media()).containsExactly(
                new QuestionView.MediaItem(201L, MediaKind.IMAGE, MediaRole.QUESTION, "/api/games/9/media/201"),
                new QuestionView.MediaItem(202L, MediaKind.IMAGE, MediaRole.ANSWER, "/api/games/9/media/202"));
        assertThat(view.data()).isEqualTo(new OpenType.RevealedData(List.of("Leonardo da Vinci", "Da Vinci")));
    }

    @Test
    void masterViewExposesEverythingWithMasterMediaUrls() {
        QuestionView view = type.buildMasterView(sampleQuestion());

        assertThat(view.explanation()).isEqualTo("Completed around 1503.");
        assertThat(view.media()).containsExactly(
                new QuestionView.MediaItem(201L, MediaKind.IMAGE, MediaRole.QUESTION, "/media/201"),
                new QuestionView.MediaItem(202L, MediaKind.IMAGE, MediaRole.ANSWER, "/media/202"));
        assertThat(view.data()).isEqualTo(new OpenType.RevealedData(List.of("Leonardo da Vinci", "Da Vinci")));
    }
}
