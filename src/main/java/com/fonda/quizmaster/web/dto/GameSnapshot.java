package com.fonda.quizmaster.web.dto;

import com.fonda.quizmaster.game.GameMode;
import com.fonda.quizmaster.game.GamePhase;
import com.fonda.quizmaster.game.TeamState;
import com.fonda.quizmaster.types.QuestionView;
import java.util.List;

/** Server-built snapshot of a game for either players or the master. */
public record GameSnapshot(
        Long id,
        String quizName,
        GameMode mode,
        GamePhase phase,
        Long currentQuestionId,
        int playedCount,
        int questionCount,
        String currentCategoryName,
        List<Integer> pointScale,
        boolean strictShape,
        List<BoardCategoryView> board,
        List<TeamState> teams,
        QuestionView currentQuestion,
        int seq) {

    public GameSnapshot {
        pointScale = pointScale == null ? List.of() : List.copyOf(pointScale);
        board = board == null ? List.of() : List.copyOf(board);
        teams = teams == null ? List.of() : List.copyOf(teams);
    }
}
