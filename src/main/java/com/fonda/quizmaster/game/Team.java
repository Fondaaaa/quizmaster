package com.fonda.quizmaster.game;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

    protected Team() {}

    public Team(Long gameId, String name) {
        this.gameId = gameId;
        this.name = name;
    }

    public Long getId() { return id; }
    public Long getGameId() { return gameId; }
    public String getName() { return name; }
}
