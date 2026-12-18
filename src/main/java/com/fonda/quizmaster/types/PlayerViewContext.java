package com.fonda.quizmaster.types;

/** Context passed to QuestionType.buildPlayerView so plugins stay decoupled from game state and URL routing. */
public record PlayerViewContext(boolean revealed, Long gameId) {

    public String mediaUrl(Long mediaId) {
        return "/api/games/" + gameId + "/media/" + mediaId;
    }
}
