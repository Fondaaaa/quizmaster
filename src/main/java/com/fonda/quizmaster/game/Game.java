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

@Entity
@Table(name = "game")
public class Game {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "quiz_id")
    private Long quizId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private GameStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private GameMode mode;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Convert(converter = GameJsonConverters.GameStateConverter.class)
    @Column(name = "state_json")
    private GameState state;

    protected Game() {}

    public Game(Long quizId, GameMode mode) {
        this.quizId = quizId;
        this.mode = mode;
        this.status = GameStatus.LOBBY;
    }

    public Long getId() { return id; }
    public Long getQuizId() { return quizId; }
    public GameStatus getStatus() { return status; }
    public void setStatus(GameStatus status) { this.status = status; }
    public GameMode getMode() { return mode; }
    public Instant getCreatedAt() { return createdAt; }
    public GameState getState() { return state; }
    public void setState(GameState state) { this.state = state; }
}
