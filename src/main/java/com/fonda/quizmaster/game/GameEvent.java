package com.fonda.quizmaster.game;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Append-only game event row. Never updated or deleted. */
@Entity
@Table(name = "game_event")
public class GameEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "game_id", nullable = false)
    private Long gameId;

    @Column(nullable = false)
    private int seq;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private GameEventType type;

    @Convert(converter = GameJsonConverters.GameEventPayloadConverter.class)
    @Column(name = "payload_json", nullable = false)
    private GameEventPayload payload;

    @Column(nullable = false)
    private Instant ts;

    protected GameEvent() {}

    public GameEvent(Long gameId, int seq, GameEventPayload payload, Instant ts) {
        this.gameId = gameId;
        this.seq = seq;
        this.type = payload.eventType();
        this.payload = payload;
        this.ts = ts;
    }

    public Long getId() { return id; }
    public Long getGameId() { return gameId; }
    public int getSeq() { return seq; }
    public GameEventType getType() { return type; }
    public GameEventPayload getPayload() { return payload; }
    public Instant getTs() { return ts; }
}
