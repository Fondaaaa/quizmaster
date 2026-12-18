package com.fonda.quizmaster.types;

import com.fonda.quizmaster.game.MediaRef;
import com.fonda.quizmaster.game.QuestionSnapshot;
import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.MediaRole;
import com.fonda.quizmaster.quiz.QuestionKind;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class MultipleChoiceType implements QuestionType {

    @Override
    public QuestionKind id() {
        return QuestionKind.MULTIPLE_CHOICE;
    }

    @Override
    public QuestionView buildPlayerView(QuestionSnapshot question, PlayerViewContext ctx) {
        if (!ctx.revealed()) {
            List<QuestionView.MediaItem> media = question.media().stream()
                    .filter(m -> m.role() == MediaRole.QUESTION)
                    .map(m -> toMediaItem(m, ctx.mediaUrl(m.id())))
                    .toList();
            List<PlayerOption> options = question.options().stream()
                    .map(o -> new PlayerOption(o.id(), o.text()))
                    .toList();
            return new QuestionView(
                    question.id(),
                    id(),
                    question.text(),
                    question.points(),
                    media,
                    null,
                    new PlayerData(options));
        }

        List<QuestionView.MediaItem> media = question.media().stream()
                .map(m -> toMediaItem(m, ctx.mediaUrl(m.id())))
                .toList();
        return new QuestionView(
                question.id(),
                id(),
                question.text(),
                question.points(),
                media,
                question.explanation(),
                new RevealedData(question.options()));
    }

    @Override
    public QuestionView buildMasterView(QuestionSnapshot question) {
        List<QuestionView.MediaItem> media = question.media().stream()
                .map(m -> toMediaItem(m, "/media/" + m.id()))
                .toList();
        return new QuestionView(
                question.id(),
                id(),
                question.text(),
                question.points(),
                media,
                question.explanation(),
                new RevealedData(question.options()));
    }

    private static QuestionView.MediaItem toMediaItem(MediaRef ref, String url) {
        return new QuestionView.MediaItem(ref.id(), ref.kind(), ref.role(), url);
    }

    public record PlayerOption(String id, String text) {}

    public record PlayerData(List<PlayerOption> options) implements QuestionView.Data {}

    public record RevealedData(List<McOption> options) implements QuestionView.Data {}
}
