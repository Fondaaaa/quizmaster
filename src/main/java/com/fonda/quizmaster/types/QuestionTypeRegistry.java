package com.fonda.quizmaster.types;

import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.web.BadRequestException;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Auto-registers all QuestionType Spring beans by their QuestionKind id. */
@Component
public class QuestionTypeRegistry {

    private final Map<QuestionKind, QuestionType> types;

    public QuestionTypeRegistry(List<QuestionType> plugins) {
        Map<QuestionKind, QuestionType> map = new EnumMap<>(QuestionKind.class);
        for (QuestionType plugin : plugins) {
            QuestionType existing = map.putIfAbsent(plugin.id(), plugin);
            if (existing != null) {
                throw new IllegalStateException("Duplicate QuestionType registered for " + plugin.id());
            }
        }
        this.types = Map.copyOf(map);
    }

    public QuestionType get(QuestionKind kind) {
        QuestionType type = types.get(kind);
        if (type == null) {
            throw new BadRequestException("Unsupported question type: " + kind);
        }
        return type;
    }

    public boolean supports(QuestionKind kind) {
        return types.containsKey(kind);
    }
}
