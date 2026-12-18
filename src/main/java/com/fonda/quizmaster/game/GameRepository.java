package com.fonda.quizmaster.game;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GameRepository extends JpaRepository<Game, Long> {

    List<Game> findByStatusInOrderByCreatedAtDesc(Collection<GameStatus> statuses);
}
