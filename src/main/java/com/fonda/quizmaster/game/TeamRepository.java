package com.fonda.quizmaster.game;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeamRepository extends JpaRepository<Team, Long> {

    List<Team> findByGameIdOrderByIdAsc(Long gameId);

    boolean existsByGameIdAndNameIgnoreCase(Long gameId, String name);
}
