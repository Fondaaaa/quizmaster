package com.fonda.quizmaster.game;

import com.fonda.quizmaster.web.dto.GameSnapshot;

/** Hook notified after a game state change commits, used to broadcast live snapshots. */
@FunctionalInterface
public interface GameUpdateListener {

    void onGameUpdated(Long gameId, GameSnapshot playerSnapshot, GameSnapshot masterSnapshot);
}
