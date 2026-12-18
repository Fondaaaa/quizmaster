package com.fonda.quizmaster.game;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GameEventRepository extends JpaRepository<GameEvent, Long> {

    List<GameEvent> findByGameIdOrderBySeqAsc(Long gameId);

    List<GameEvent> findByGameIdAndSeqGreaterThanOrderBySeqAsc(Long gameId, int afterSeq);
}
