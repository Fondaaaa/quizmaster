package com.fonda.quizmaster.web;

import com.fonda.quizmaster.game.GameService;
import com.fonda.quizmaster.web.dto.ReturnToBoardRequest;
import com.fonda.quizmaster.web.dto.ScoreAdjustmentRequest;
import com.fonda.quizmaster.web.dto.SelectQuestionRequest;
import com.fonda.quizmaster.web.dto.SetTurnRequest;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

@Controller
public class GameStompController {

    private final GameService gameService;

    public GameStompController(GameService gameService) {
        this.gameService = gameService;
    }

    @MessageMapping("/master/games/{id}/start")
    public void start(@DestinationVariable Long id) {
        gameService.start(id);
    }

    @MessageMapping("/master/games/{id}/select")
    public void selectQuestion(
            @DestinationVariable Long id, @Valid @Payload SelectQuestionRequest body) {
        gameService.selectQuestion(id, body.questionId());
    }

    @MessageMapping("/master/games/{id}/lock")
    public void lock(@DestinationVariable Long id) {
        gameService.lock(id);
    }

    @MessageMapping("/master/games/{id}/reveal")
    public void reveal(@DestinationVariable Long id) {
        gameService.reveal(id);
    }

    @MessageMapping("/master/games/{id}/board")
    public void returnToBoard(
            @DestinationVariable Long id,
            @Payload(required = false) ReturnToBoardRequest body) {
        gameService.returnToBoard(id, body != null && body.recordTry());
    }

    @MessageMapping("/master/games/{id}/finish")
    public void finish(@DestinationVariable Long id) {
        gameService.finish(id);
    }

    @MessageMapping("/master/games/{id}/score")
    public void adjustScore(
            @DestinationVariable Long id, @Valid @Payload ScoreAdjustmentRequest body) {
        gameService.adjustScore(id, body.teamId(), body.delta(), body.reason(), body.questionId());
    }

    @MessageMapping("/master/games/{id}/turn")
    public void setCurrentTurn(
            @DestinationVariable Long id, @Valid @Payload SetTurnRequest body) {
        gameService.setCurrentTurn(id, body.teamId());
    }
}
