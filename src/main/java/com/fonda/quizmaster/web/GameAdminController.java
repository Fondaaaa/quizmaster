package com.fonda.quizmaster.web;

import com.fonda.quizmaster.game.GameService;
import com.fonda.quizmaster.types.QuestionView;
import com.fonda.quizmaster.web.dto.CreateGameRequest;
import com.fonda.quizmaster.web.dto.GameSnapshot;
import com.fonda.quizmaster.web.dto.ReturnToBoardRequest;
import com.fonda.quizmaster.web.dto.ScoreAdjustmentRequest;
import com.fonda.quizmaster.web.dto.SelectQuestionRequest;
import com.fonda.quizmaster.web.dto.SetTurnRequest;
import com.fonda.quizmaster.web.dto.TeamOrderRequest;
import com.fonda.quizmaster.web.dto.TeamRequest;
import com.fonda.quizmaster.web.dto.UpdateTeamColorRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/games")
public class GameAdminController {

    private final GameService gameService;

    public GameAdminController(GameService gameService) {
        this.gameService = gameService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GameSnapshot createGame(@Valid @RequestBody CreateGameRequest body) {
        return gameService.createGame(body.quizId(), body.mode());
    }

    @GetMapping("/{id}")
    public GameSnapshot getGame(@PathVariable Long id) {
        return gameService.getMasterSnapshot(id);
    }

    @GetMapping("/{id}/questions")
    public List<QuestionView> getQuestions(@PathVariable Long id) {
        return gameService.getMasterQuestions(id);
    }

    @PostMapping("/{id}/teams")
    @ResponseStatus(HttpStatus.CREATED)
    public GameSnapshot addTeam(@PathVariable Long id, @Valid @RequestBody TeamRequest body) {
        return gameService.addTeam(id, body.name(), body.color());
    }

    @PutMapping("/{id}/teams/{teamId}/color")
    public GameSnapshot updateTeamColor(
            @PathVariable Long id,
            @PathVariable Long teamId,
            @Valid @RequestBody UpdateTeamColorRequest body) {
        return gameService.updateTeamColor(id, teamId, body.color());
    }

    @DeleteMapping("/{id}/teams/{teamId}")
    public GameSnapshot removeTeam(@PathVariable Long id, @PathVariable Long teamId) {
        return gameService.removeTeam(id, teamId);
    }

    @PutMapping("/{id}/teams/order")
    public GameSnapshot reorderTeams(
            @PathVariable Long id, @Valid @RequestBody TeamOrderRequest body) {
        return gameService.reorderTeams(id, body.teamIds());
    }

    @PostMapping("/{id}/turn")
    public GameSnapshot setCurrentTurn(
            @PathVariable Long id, @Valid @RequestBody SetTurnRequest body) {
        return gameService.setCurrentTurn(id, body.teamId());
    }

    @PostMapping("/{id}/start")
    public GameSnapshot start(@PathVariable Long id) {
        return gameService.start(id);
    }

    @PostMapping("/{id}/select")
    public GameSnapshot selectQuestion(
            @PathVariable Long id, @Valid @RequestBody SelectQuestionRequest body) {
        return gameService.selectQuestion(id, body.questionId());
    }

    @PostMapping("/{id}/lock")
    public GameSnapshot lock(@PathVariable Long id) {
        return gameService.lock(id);
    }

    @PostMapping("/{id}/reveal")
    public GameSnapshot reveal(@PathVariable Long id) {
        return gameService.reveal(id);
    }

    @PostMapping("/{id}/board")
    public GameSnapshot returnToBoard(
            @PathVariable Long id,
            @RequestBody(required = false) ReturnToBoardRequest body) {
        return gameService.returnToBoard(id, body != null && body.recordTry());
    }

    @PostMapping("/{id}/score")
    public GameSnapshot adjustScore(
            @PathVariable Long id, @Valid @RequestBody ScoreAdjustmentRequest body) {
        return gameService.adjustScore(id, body.teamId(), body.delta(), body.reason(), body.questionId());
    }

    @PostMapping("/{id}/finish")
    public GameSnapshot finish(@PathVariable Long id) {
        return gameService.finish(id);
    }
}
