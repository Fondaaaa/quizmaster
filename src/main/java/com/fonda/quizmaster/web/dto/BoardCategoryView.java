package com.fonda.quizmaster.web.dto;

import java.util.List;

/** One category column/row on the game board. */
public record BoardCategoryView(
        Long id,
        String name,
        String description,
        List<BoardTileView> tiles) {

    public BoardCategoryView {
        tiles = tiles == null ? List.of() : List.copyOf(tiles);
    }
}
