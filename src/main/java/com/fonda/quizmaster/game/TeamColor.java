package com.fonda.quizmaster.game;

import java.util.Collection;
import java.util.EnumSet;
import java.util.Set;

/** Curated theme-aware team color tokens. */
public enum TeamColor {
    RED,
    BLUE,
    GREEN,
    ORANGE,
    PURPLE,
    TEAL,
    PINK,
    SLATE;

    public static TeamColor forIndex(int index) {
        TeamColor[] all = values();
        return all[Math.floorMod(index, all.length)];
    }

    public static TeamColor nextUnused(Collection<TeamState> teams) {
        Set<TeamColor> used = EnumSet.noneOf(TeamColor.class);
        for (TeamState team : teams) {
            if (team.color() != null) {
                used.add(team.color());
            }
        }
        for (TeamColor color : values()) {
            if (!used.contains(color)) {
                return color;
            }
        }
        return forIndex(teams.size());
    }
}
