package com.fonda.quizmaster.types;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fonda.quizmaster.game.QuestionSnapshot;
import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.web.BadRequestException;
import java.util.List;
import org.junit.jupiter.api.Test;

class QuestionTypeRegistryTest {

    private static QuestionType stub(QuestionKind kind) {
        return new QuestionType() {
            @Override
            public QuestionKind id() {
                return kind;
            }

            @Override
            public QuestionView buildPlayerView(QuestionSnapshot question, PlayerViewContext ctx) {
                return null;
            }

            @Override
            public QuestionView buildMasterView(QuestionSnapshot question) {
                return null;
            }
        };
    }

    @Test
    void registersAndLooksUpByKind() {
        QuestionType mc = stub(QuestionKind.MULTIPLE_CHOICE);
        QuestionTypeRegistry registry = new QuestionTypeRegistry(List.of(mc));

        assertThat(registry.supports(QuestionKind.MULTIPLE_CHOICE)).isTrue();
        assertThat(registry.supports(QuestionKind.OPEN)).isFalse();
        assertThat(registry.get(QuestionKind.MULTIPLE_CHOICE)).isSameAs(mc);
    }

    @Test
    void throwsBadRequestForUnregisteredKind() {
        QuestionTypeRegistry registry = new QuestionTypeRegistry(List.of());

        assertThatThrownBy(() -> registry.get(QuestionKind.OPEN))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void rejectsDuplicateRegistration() {
        List<QuestionType> duplicates = List.of(
                stub(QuestionKind.MULTIPLE_CHOICE),
                stub(QuestionKind.MULTIPLE_CHOICE));

        assertThatThrownBy(() -> new QuestionTypeRegistry(duplicates))
                .isInstanceOf(IllegalStateException.class);
    }
}
