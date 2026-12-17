package com.fonda.quizmaster.quiz;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.List;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** JSON column converters for typed records. */
final class JsonConverters {

    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    private JsonConverters() {}

    @Converter
    static class Options implements AttributeConverter<List<McOption>, String> {
        private static final TypeReference<List<McOption>> TYPE = new TypeReference<>() {};

        @Override
        public String convertToDatabaseColumn(List<McOption> value) {
            return MAPPER.writeValueAsString(value == null ? List.of() : value);
        }

        @Override
        public List<McOption> convertToEntityAttribute(String json) {
            return json == null || json.isBlank() ? List.of() : MAPPER.readValue(json, TYPE);
        }
    }

    @Converter
    static class Settings implements AttributeConverter<QuizSettings, String> {
        @Override
        public String convertToDatabaseColumn(QuizSettings value) {
            return value == null ? null : MAPPER.writeValueAsString(value);
        }

        @Override
        public QuizSettings convertToEntityAttribute(String json) {
            return json == null || json.isBlank() ? QuizSettings.defaults() : MAPPER.readValue(json, QuizSettings.class);
        }
    }
}
