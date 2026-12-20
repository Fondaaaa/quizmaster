package com.fonda.quizmaster.game;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "team")
public class Team {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "game_id", nullable = false)
    private Long gameId;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "color")
    private TeamColor color;

    protected Team() {}

    public Team(Long gameId, String name) {
        this(gameId, name, null);
    }

    public Team(Long gameId, String name, TeamColor color) {
        this.gameId = gameId;
        this.name = name;
        this.color = color;
    }

    public Long getId() { return id; }
    public Long getGameId() { return gameId; }
    public String getName() { return name; }
    public TeamColor getColor() { return color; }
    public void setColor(TeamColor color) { this.color = color; }
}
