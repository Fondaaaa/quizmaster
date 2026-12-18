package com.fonda.quizmaster.web;

import com.fonda.quizmaster.game.GameUpdateListener;
import com.fonda.quizmaster.web.dto.GameSnapshot;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
public class GameBroadcaster implements GameUpdateListener {

    private final SimpMessagingTemplate messaging;

    public GameBroadcaster(SimpMessagingTemplate messaging) {
        this.messaging = messaging;
    }

    @Override
    public void onGameUpdated(Long gameId, GameSnapshot playerSnapshot, GameSnapshot masterSnapshot) {
        messaging.convertAndSend("/topic/games/" + gameId + "/player", playerSnapshot);
        messaging.convertAndSend("/topic/games/" + gameId + "/master", masterSnapshot);
    }
}
