package com.fonda.quizmaster.web;

import com.fonda.quizmaster.game.GameService;
import com.fonda.quizmaster.quiz.MediaService;
import com.fonda.quizmaster.web.dto.GameSnapshot;
import com.fonda.quizmaster.web.dto.GameSummary;
import com.fonda.quizmaster.web.dto.PlayerQuestionDetail;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/games")
public class GamePublicController {

    private final GameService gameService;
    private final MediaService mediaService;

    public GamePublicController(GameService gameService, MediaService mediaService) {
        this.gameService = gameService;
        this.mediaService = mediaService;
    }

    @GetMapping
    public List<GameSummary> listActiveGames() {
        return gameService.listActiveGames();
    }

    @GetMapping("/{id}")
    public GameSnapshot getGame(@PathVariable Long id) {
        return gameService.getPlayerSnapshot(id);
    }

    @GetMapping("/{id}/questions/{questionId}")
    public PlayerQuestionDetail getQuestion(@PathVariable Long id, @PathVariable Long questionId) {
        return gameService.getPlayerQuestion(id, questionId);
    }

    @GetMapping("/{id}/media/{mediaId}")
    public ResponseEntity<Resource> serveMedia(@PathVariable Long id, @PathVariable Long mediaId) {
        if (!gameService.isMediaVisibleToPlayers(id, mediaId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        MediaService.MediaContent content = mediaService.load(mediaId);
        return ResponseEntity.ok()
                .contentType(content.contentType())
                .header("X-Content-Type-Options", "nosniff")
                .body(content.resource());
    }
}
