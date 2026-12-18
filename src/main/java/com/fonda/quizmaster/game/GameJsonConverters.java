package com.fonda.quizmaster.game;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import tools.jackson.databind.json.JsonMapper;

/** JSON column converters for game state snapshots and event payloads. */
final class GameJsonConverters {

    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    private GameJsonConverters() {}

    @Converter
    static class GameStateConverter implements AttributeConverter<GameState, String> {

        @Override
        public String convertToDatabaseColumn(GameState value) {
            return value == null ? null : MAPPER.writeValueAsString(value);
        }

        @Override
        public GameState convertToEntityAttribute(String json) {
            return json == null || json.isBlank() ? null : MAPPER.readValue(json, GameState.class);
        }
    }

    @Converter
    static class GameEventPayloadConverter implements AttributeConverter<GameEventPayload, String> {

        @Override
        public String convertToDatabaseColumn(GameEventPayload value) {
            return value == null ? null : MAPPER.writeValueAsString(value);
        }

        @Override
        public GameEventPayload convertToEntityAttribute(String json) {
            return json == null || json.isBlank() ? null : MAPPER.readValue(json, GameEventPayload.class);
        }
    }
}
