package com.fonda.quizmaster.game;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fonda.quizmaster.quiz.Category;
import com.fonda.quizmaster.quiz.McOption;
import com.fonda.quizmaster.quiz.Media;
import com.fonda.quizmaster.quiz.MediaKind;
import com.fonda.quizmaster.quiz.MediaRole;
import com.fonda.quizmaster.quiz.Question;
import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.quiz.Quiz;
import com.fonda.quizmaster.quiz.QuizRepository;
import com.fonda.quizmaster.quiz.QuizSettings;
import com.fonda.quizmaster.quiz.UnlockConditionKind;
import com.fonda.quizmaster.quiz.UnlockRule;
import com.fonda.quizmaster.types.MultipleChoiceType;
import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.ForbiddenException;
import com.fonda.quizmaster.web.NotFoundException;
import com.fonda.quizmaster.web.dto.BoardTileView;
import com.fonda.quizmaster.web.dto.GameSnapshot;
import com.fonda.quizmaster.web.dto.PlayerQuestionDetail;
import com.fonda.quizmaster.web.dto.QuestionAttemptView;
import com.fonda.quizmaster.web.dto.UnlockConditionView;
import jakarta.persistence.EntityManager;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class GameServiceTest {

    @Autowired GameService gameService;
    @Autowired QuizRepository quizzes;
    @Autowired GameRepository games;
    @Autowired EntityManager em;

    private Quiz saveQuizWithTwoMcQuestions() {
        Quiz quiz = new Quiz("Trivia", "General knowledge");
        Category category = new Category("General", null, QuestionKind.MULTIPLE_CHOICE, 1);
        category.setPosition(0);

        Question q1 = new Question("Capital of France?", null,
                List.of(new McOption("a", "Paris", true), new McOption("b", "Lyon", false)));
        q1.setPosition(0);
        q1.setPoints(2);
        q1.setExplanation("Paris since 987");
        q1.addMedia(new Media(MediaKind.IMAGE, MediaRole.QUESTION, "q1.png"));
        q1.addMedia(new Media(MediaKind.IMAGE, MediaRole.ANSWER, "a1.png"));
        category.addQuestion(q1);

        Question q2 = new Question("2 + 2?", null,
                List.of(new McOption("a", "4", true), new McOption("b", "5", false)));
        q2.setPosition(1);
        category.addQuestion(q2);

        quiz.addCategory(category);
        return quizzes.saveAndFlush(quiz);
    }

    @Test
    void fullGameLifecycleAndPlayerMediaVisibility() {
        Quiz quiz = saveQuizWithTwoMcQuestions();
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();
        Long q2Id = quiz.getCategories().getFirst().getQuestions().get(1).getId();
        Long qMediaId = quiz.getCategories().getFirst().getQuestions().get(0).getMedia().get(0).getId();
        Long aMediaId = quiz.getCategories().getFirst().getQuestions().get(0).getMedia().get(1).getId();

        GameSnapshot created = gameService.createGame(quiz.getId(), GameMode.TEAMS);
        Long gameId = created.id();
        assertThat(created.phase()).isEqualTo(GamePhase.LOBBY);
        assertThat(created.currentQuestion()).isNull();
        assertThat(created.playedCount()).isZero();
        assertThat(gameService.listActiveGames()).extracting(g -> g.id()).contains(gameId);
        assertThat(gameService.isMediaVisibleToPlayers(gameId, qMediaId)).isFalse();
        assertThat(gameService.isMediaVisibleToPlayers(gameId, aMediaId)).isFalse();

        GameSnapshot withTeams = gameService.addTeam(gameId, "Alpha");
        Long alphaId = withTeams.teams().get(0).id();
        GameSnapshot withTwo = gameService.addTeam(gameId, "Beta");
        Long betaId = withTwo.teams().get(1).id();
        gameService.removeTeam(gameId, betaId);

        GameSnapshot board = gameService.start(gameId);
        assertThat(board.phase()).isEqualTo(GamePhase.BOARD);
        assertThat(board.currentQuestionId()).isNull();
        assertThat(board.currentQuestion()).isNull();
        assertThat(board.currentTeamId()).isEqualTo(alphaId);
        assertThat(board.playedCount()).isZero();
        assertThat(board.board()).hasSize(1);
        assertThat(board.board().getFirst().tiles()).allMatch(t -> !t.played());
        assertThat(gameService.isMediaVisibleToPlayers(gameId, qMediaId)).isFalse();

        GameSnapshot opened = gameService.selectQuestion(gameId, q1Id);
        assertThat(opened.phase()).isEqualTo(GamePhase.QUESTION_OPEN);
        assertThat(opened.currentQuestionId()).isEqualTo(q1Id);
        assertThat(opened.currentCategoryName()).isEqualTo("General");
        assertThat(opened.playedCount()).isZero();
        assertThat(opened.board().getFirst().tiles().get(0).opened()).isTrue();
        assertThat(opened.board().getFirst().tiles().get(0).played()).isFalse();
        assertThat(opened.board().getFirst().tiles().get(1).opened()).isFalse();

        // Player view before reveal hides correct/explanation/answer media
        GameSnapshot playerOpen = gameService.getPlayerSnapshot(gameId);
        assertThat(playerOpen.currentQuestion().explanation()).isNull();
        assertThat(playerOpen.currentQuestion().data()).isInstanceOf(MultipleChoiceType.PlayerData.class);
        assertThat(gameService.isMediaVisibleToPlayers(gameId, qMediaId)).isTrue();
        assertThat(gameService.isMediaVisibleToPlayers(gameId, aMediaId)).isFalse();

        // Direct QUESTION_OPEN -> REVEAL (LOCKED optional in v1); auto-awards points to active team
        GameSnapshot revealed = gameService.reveal(gameId);
        assertThat(revealed.playedCount()).isEqualTo(1);
        assertThat(revealed.board().getFirst().tiles().get(0).played()).isTrue();
        assertThat(revealed.board().getFirst().tiles().get(0).revealed()).isTrue();
        assertThat(revealed.teams()).containsExactly(new TeamState(alphaId, "Alpha", 2, TeamColor.RED));
        GameSnapshot playerRevealed = gameService.getPlayerSnapshot(gameId);
        assertThat(playerRevealed.currentQuestion().explanation()).isEqualTo("Paris since 987");
        assertThat(playerRevealed.currentQuestion().data()).isInstanceOf(MultipleChoiceType.RevealedData.class);
        assertThat(gameService.isMediaVisibleToPlayers(gameId, aMediaId)).isTrue();

        // Manual score adjustment still works on top of auto-award
        GameSnapshot scored = gameService.adjustScore(gameId, alphaId, 1, "Bonus", q1Id);
        assertThat(scored.teams()).containsExactly(new TeamState(alphaId, "Alpha", 3, TeamColor.RED));

        GameSnapshot backToBoard = gameService.returnToBoard(gameId);
        assertThat(backToBoard.phase()).isEqualTo(GamePhase.BOARD);
        assertThat(backToBoard.currentQuestionId()).isNull();
        assertThat(backToBoard.currentQuestion()).isNull();
        // Revealed question media remains visible for player question detail review
        assertThat(gameService.isMediaVisibleToPlayers(gameId, qMediaId)).isTrue();
        assertThat(gameService.isMediaVisibleToPlayers(gameId, aMediaId)).isTrue();

        // Select question 2, lock, reveal, return to board, then finish
        GameSnapshot q2Open = gameService.selectQuestion(gameId, q2Id);
        assertThat(q2Open.phase()).isEqualTo(GamePhase.QUESTION_OPEN);
        assertThat(q2Open.currentQuestionId()).isEqualTo(q2Id);
        assertThat(q2Open.playedCount()).isEqualTo(1);

        gameService.lock(gameId);
        GameSnapshot q2Revealed = gameService.reveal(gameId);
        assertThat(q2Revealed.playedCount()).isEqualTo(2);
        gameService.returnToBoard(gameId);
        GameSnapshot finished = gameService.finish(gameId);
        assertThat(finished.phase()).isEqualTo(GamePhase.FINISHED);
        assertThat(finished.currentQuestion()).isNull();
        assertThat(gameService.listActiveGames()).extracting(g -> g.id()).doesNotContain(gameId);
    }

    @Test
    void resumesFromEventLogWhenCachedStateIsClearedAndIsolatesQuizEdits() {
        Quiz quiz = saveQuizWithTwoMcQuestions();
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();
        Long gameId = gameService.createGame(quiz.getId(), GameMode.SOLO).id();
        GameSnapshot afterTeam = gameService.addTeam(gameId, "Solo");
        Long teamId = afterTeam.teams().get(0).id();
        gameService.start(gameId);
        gameService.selectQuestion(gameId, q1Id);
        gameService.adjustScore(gameId, teamId, 5, "Great", null);

        // Mutate the original quiz after game creation
        quiz.setName("Renamed Quiz");
        quiz.getCategories().getFirst().getQuestions().get(0).setText("Changed question?");
        quizzes.saveAndFlush(quiz);

        // Wipe cached state_json to simulate crash recovery / full event replay
        Game game = games.findById(gameId).orElseThrow();
        game.setState(null);
        games.saveAndFlush(game);
        em.clear();

        GameSnapshot resumed = gameService.getMasterSnapshot(gameId);
        assertThat(resumed.quizName()).isEqualTo("Trivia");
        assertThat(resumed.currentQuestionId()).isEqualTo(q1Id);
        assertThat(resumed.playedCount()).isZero();
        assertThat(resumed.board().getFirst().tiles().get(0).opened()).isTrue();
        assertThat(resumed.currentQuestion().text()).isEqualTo("Capital of France?");
        assertThat(resumed.phase()).isEqualTo(GamePhase.QUESTION_OPEN);
        assertThat(resumed.teams()).containsExactly(new TeamState(teamId, "Solo", 5, TeamColor.RED));
    }

    @Test
    void rejectsInvalidCommandsAndEmptyQuiz() {
        Quiz emptyQuiz = quizzes.saveAndFlush(new Quiz("Empty", null));
        assertThatThrownBy(() -> gameService.createGame(emptyQuiz.getId(), GameMode.TEAMS))
                .isInstanceOf(BadRequestException.class);

        Quiz quiz = saveQuizWithTwoMcQuestions();
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();
        Long gameId = gameService.createGame(quiz.getId(), GameMode.TEAMS).id();
        gameService.addTeam(gameId, "Alpha");
        assertThatThrownBy(() -> gameService.addTeam(gameId, "alpha"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.selectQuestion(gameId, q1Id))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.reveal(gameId))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.returnToBoard(gameId))
                .isInstanceOf(BadRequestException.class);

        gameService.start(gameId);
        assertThatThrownBy(() -> gameService.start(gameId))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.returnToBoard(gameId))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.selectQuestion(gameId, 99999L))
                .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> gameService.adjustScore(gameId, 9999L, 1, null, null))
                .isInstanceOf(NotFoundException.class);

        gameService.selectQuestion(gameId, q1Id);
        gameService.reveal(gameId);
        assertThatThrownBy(() -> gameService.returnToBoard(gameId, true))
                .isInstanceOf(BadRequestException.class);
        gameService.returnToBoard(gameId);
        assertThatThrownBy(() -> gameService.selectQuestion(gameId, q1Id))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void allowsReopeningUnrevealedQuestionsUntilMaxTriesExhausted() {
        Quiz quiz = new Quiz("Retry Quiz", null);
        quiz.setSettings(new QuizSettings(List.of(100, 200), 2, null));
        Category category = new Category("General", null, QuestionKind.MULTIPLE_CHOICE, 100);
        category.setPosition(0);
        Question q1 = new Question("Q1", null, List.of(new McOption("a", "Yes", true)));
        q1.setPosition(0);
        category.addQuestion(q1);
        quiz.addCategory(category);
        quiz = quizzes.saveAndFlush(quiz);
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();

        Long gameId = gameService.createGame(quiz.getId(), GameMode.TEAMS).id();
        gameService.start(gameId);

        // Open and back out without recording a try
        gameService.selectQuestion(gameId, q1Id);
        GameSnapshot backNoTry = gameService.returnToBoard(gameId, false);
        BoardTileView tile0 = backNoTry.board().getFirst().tiles().get(0);
        assertThat(tile0.opened()).isTrue();
        assertThat(tile0.played()).isFalse();
        assertThat(tile0.tries()).isZero();
        assertThat(tile0.maxTries()).isEqualTo(2);

        // First wrong try -> still re-openable
        gameService.selectQuestion(gameId, q1Id);
        GameSnapshot afterTry1 = gameService.returnToBoard(gameId, true);
        BoardTileView tile1 = afterTry1.board().getFirst().tiles().get(0);
        assertThat(tile1.tries()).isEqualTo(1);
        assertThat(tile1.played()).isFalse();
        assertThat(afterTry1.playedCount()).isZero();

        // Second wrong try -> exhausted, locked out of re-selection
        gameService.selectQuestion(gameId, q1Id);
        GameSnapshot afterTry2 = gameService.returnToBoard(gameId, true);
        BoardTileView tile2 = afterTry2.board().getFirst().tiles().get(0);
        assertThat(tile2.tries()).isEqualTo(2);
        assertThat(tile2.played()).isTrue();
        assertThat(tile2.revealed()).isFalse();
        assertThat(afterTry2.playedCount()).isEqualTo(1);

        assertThatThrownBy(() -> gameService.selectQuestion(gameId, q1Id))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void enforcesUnlockRulesForTotalScoreTeamScoreAndPositionsCleared() {
        // 1. TOTAL_SCORE unlock rule
        Quiz totalQuiz = saveThreeTierQuiz(new QuizSettings(
                List.of(100, 200, 300), null, new UnlockRule(3, UnlockConditionKind.TOTAL_SCORE, 300)));
        Long tq3Id = totalQuiz.getCategories().getFirst().getQuestions().get(2).getId();
        Long totalGameId = gameService.createGame(totalQuiz.getId(), GameMode.TEAMS).id();
        Long t1 = gameService.addTeam(totalGameId, "A").teams().get(0).id();
        Long t2 = gameService.addTeam(totalGameId, "B").teams().get(1).id();
        GameSnapshot totalBoard = gameService.start(totalGameId);

        assertThat(totalBoard.board().getFirst().tiles().get(0).locked()).isFalse();
        assertThat(totalBoard.board().getFirst().tiles().get(1).locked()).isFalse();
        assertThat(totalBoard.board().getFirst().tiles().get(2).locked()).isTrue();
        assertThat(totalBoard.board().getFirst().tiles().get(2).unlockCondition())
                .isEqualTo(new UnlockConditionView(UnlockConditionKind.TOTAL_SCORE, 300));
        assertThatThrownBy(() -> gameService.selectQuestion(totalGameId, tq3Id))
                .isInstanceOf(BadRequestException.class);

        gameService.adjustScore(totalGameId, t1, 150, null, null);
        GameSnapshot unlockedTotal = gameService.adjustScore(totalGameId, t2, 150, null, null);
        assertThat(unlockedTotal.board().getFirst().tiles().get(2).locked()).isFalse();
        assertThat(unlockedTotal.board().getFirst().tiles().get(2).unlockCondition()).isNull();
        assertThat(gameService.selectQuestion(totalGameId, tq3Id).currentQuestionId()).isEqualTo(tq3Id);

        // 2. TEAM_SCORE unlock rule
        Quiz teamQuiz = saveThreeTierQuiz(new QuizSettings(
                List.of(100, 200, 300), null, new UnlockRule(3, UnlockConditionKind.TEAM_SCORE, 200)));
        Long teamGameId = gameService.createGame(teamQuiz.getId(), GameMode.TEAMS).id();
        Long s1 = gameService.addTeam(teamGameId, "A").teams().get(0).id();
        Long s2 = gameService.addTeam(teamGameId, "B").teams().get(1).id();
        gameService.start(teamGameId);

        gameService.adjustScore(teamGameId, s1, 100, null, null);
        GameSnapshot stillLocked = gameService.adjustScore(teamGameId, s2, 100, null, null);
        assertThat(stillLocked.board().getFirst().tiles().get(2).locked()).isTrue();
        assertThat(stillLocked.board().getFirst().tiles().get(2).unlockCondition())
                .isEqualTo(new UnlockConditionView(UnlockConditionKind.TEAM_SCORE, 200));

        GameSnapshot teamUnlocked = gameService.adjustScore(teamGameId, s1, 100, null, null);
        assertThat(teamUnlocked.board().getFirst().tiles().get(2).locked()).isFalse();

        // 3. POSITIONS_CLEARED unlock rule (works with both reveal and maxTries exhaustion)
        Quiz posQuiz = saveThreeTierQuiz(new QuizSettings(
                List.of(100, 200, 300), 1, new UnlockRule(3, UnlockConditionKind.POSITIONS_CLEARED, 2)));
        Long pq1Id = posQuiz.getCategories().getFirst().getQuestions().get(0).getId();
        Long pq2Id = posQuiz.getCategories().getFirst().getQuestions().get(1).getId();
        Long pq3Id = posQuiz.getCategories().getFirst().getQuestions().get(2).getId();
        Long posGameId = gameService.createGame(posQuiz.getId(), GameMode.TEAMS).id();
        GameSnapshot posBoard = gameService.start(posGameId);

        assertThat(posBoard.board().getFirst().tiles().get(2).locked()).isTrue();
        assertThat(posBoard.board().getFirst().tiles().get(2).unlockCondition())
                .isEqualTo(new UnlockConditionView(UnlockConditionKind.POSITIONS_CLEARED, 2));

        // Close pos 1 via reveal
        gameService.selectQuestion(posGameId, pq1Id);
        gameService.reveal(posGameId);
        GameSnapshot afterP1 = gameService.returnToBoard(posGameId);
        assertThat(afterP1.board().getFirst().tiles().get(2).locked()).isTrue();

        // Close pos 2 via maxTries exhaustion -> unlocks pos 3!
        gameService.selectQuestion(posGameId, pq2Id);
        GameSnapshot afterP2 = gameService.returnToBoard(posGameId, true);
        assertThat(afterP2.board().getFirst().tiles().get(2).locked()).isFalse();
        assertThat(gameService.selectQuestion(posGameId, pq3Id).currentQuestionId()).isEqualTo(pq3Id);
    }

    private Quiz saveThreeTierQuiz(QuizSettings settings) {
        Quiz quiz = new Quiz("Tiered", null);
        quiz.setSettings(settings);
        Category cat = new Category("Cat", null, QuestionKind.MULTIPLE_CHOICE, 100);
        cat.setPosition(0);
        for (int i = 0; i < 3; i++) {
            Question q = new Question("Q" + (i + 1), null, List.of(new McOption("a", "A", true)));
            q.setPosition(i);
            q.setPoints((i + 1) * 100);
            cat.addQuestion(q);
        }
        quiz.addCategory(cat);
        return quizzes.saveAndFlush(quiz);
    }

    @Test
    void playerQuestionDetailRespectsOpenedAndRevealedVisibility() {
        Quiz quiz = saveQuizWithTwoMcQuestions();
        quiz.setSettings(new QuizSettings(List.of(100, 200), 2, null));
        quiz = quizzes.saveAndFlush(quiz);
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();
        Long q2Id = quiz.getCategories().getFirst().getQuestions().get(1).getId();
        Long qMediaId = quiz.getCategories().getFirst().getQuestions().get(0).getMedia().get(0).getId();
        Long aMediaId = quiz.getCategories().getFirst().getQuestions().get(0).getMedia().get(1).getId();

        Long gameId = gameService.createGame(quiz.getId(), GameMode.TEAMS).id();
        gameService.start(gameId);

        assertThatThrownBy(() -> gameService.getPlayerQuestion(gameId, q1Id))
                .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> gameService.getPlayerQuestion(gameId, 99999L))
                .isInstanceOf(NotFoundException.class);

        // Open q1 and return to board with 1 wrong try (not revealed)
        gameService.selectQuestion(gameId, q1Id);
        gameService.returnToBoard(gameId, true);

        PlayerQuestionDetail unrevealed = gameService.getPlayerQuestion(gameId, q1Id);
        assertThat(unrevealed.questionId()).isEqualTo(q1Id);
        assertThat(unrevealed.categoryName()).isEqualTo("General");
        assertThat(unrevealed.revealed()).isFalse();
        assertThat(unrevealed.exhausted()).isFalse();
        assertThat(unrevealed.tries()).isEqualTo(1);
        assertThat(unrevealed.maxTries()).isEqualTo(2);
        assertThat(unrevealed.question().explanation()).isNull();
        assertThat(unrevealed.question().data()).isInstanceOf(MultipleChoiceType.PlayerData.class);
        assertThat(gameService.isMediaVisibleToPlayers(gameId, qMediaId)).isTrue();
        assertThat(gameService.isMediaVisibleToPlayers(gameId, aMediaId)).isFalse();

        // q2 still unopened -> forbidden
        assertThatThrownBy(() -> gameService.getPlayerQuestion(gameId, q2Id))
                .isInstanceOf(ForbiddenException.class);

        // Re-open q1, reveal, and return to board -> detail now includes answer & explanation
        gameService.selectQuestion(gameId, q1Id);
        gameService.reveal(gameId);
        gameService.returnToBoard(gameId);

        PlayerQuestionDetail revealed = gameService.getPlayerQuestion(gameId, q1Id);
        assertThat(revealed.revealed()).isTrue();
        assertThat(revealed.question().explanation()).isEqualTo("Paris since 987");
        assertThat(revealed.question().data()).isInstanceOf(MultipleChoiceType.RevealedData.class);
        assertThat(gameService.isMediaVisibleToPlayers(gameId, aMediaId)).isTrue();
    }

    @Test
    void tracksTeamOrderRoundRobinTurnsManualOverrideAndAutoAward() {
        Quiz quiz = saveQuizWithTwoMcQuestions();
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId(); // 2 pts
        Long q2Id = quiz.getCategories().getFirst().getQuestions().get(1).getId(); // 1 pt

        Long gameId = gameService.createGame(quiz.getId(), GameMode.TEAMS).id();
        Long t1 = gameService.addTeam(gameId, "Alpha").teams().get(0).id();
        Long t2 = gameService.addTeam(gameId, "Beta").teams().get(1).id();
        Long t3 = gameService.addTeam(gameId, "Gamma").teams().get(2).id();

        // Reorder teams in LOBBY: Gamma -> Alpha -> Beta
        GameSnapshot reordered = gameService.reorderTeams(gameId, List.of(t3, t1, t2));
        assertThat(reordered.teams()).extracting(TeamState::id).containsExactly(t3, t1, t2);
        assertThat(reordered.currentTeamId()).isNull();

        // Invalid reorder payloads rejected
        assertThatThrownBy(() -> gameService.reorderTeams(gameId, List.of(t3, t1)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.reorderTeams(gameId, List.of(t3, t3, t1)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> gameService.setCurrentTurn(gameId, t3))
                .isInstanceOf(BadRequestException.class);

        // Start game -> first team in order (Gamma) gets turn
        GameSnapshot started = gameService.start(gameId);
        assertThat(started.currentTeamId()).isEqualTo(t3);
        assertThatThrownBy(() -> gameService.reorderTeams(gameId, List.of(t1, t2, t3)))
                .isInstanceOf(BadRequestException.class);

        // Undo keeps current team (Gamma)
        gameService.selectQuestion(gameId, q1Id);
        GameSnapshot afterUndo = gameService.returnToBoard(gameId, false);
        assertThat(afterUndo.currentTeamId()).isEqualTo(t3);

        // Wrong answer advances turn to Alpha
        gameService.selectQuestion(gameId, q1Id);
        GameSnapshot afterWrong = gameService.returnToBoard(gameId, true);
        assertThat(afterWrong.currentTeamId()).isEqualTo(t1);

        // Correct answer auto-awards 2 pts to Alpha; returning to board advances to Beta
        gameService.selectQuestion(gameId, q1Id);
        GameSnapshot afterReveal = gameService.reveal(gameId);
        assertThat(afterReveal.currentTeamId()).isEqualTo(t1);
        assertThat(afterReveal.teams()).containsExactly(
                new TeamState(t3, "Gamma", 0, TeamColor.GREEN),
                new TeamState(t1, "Alpha", 2, TeamColor.RED),
                new TeamState(t2, "Beta", 0, TeamColor.BLUE));

        GameSnapshot afterNext = gameService.returnToBoard(gameId);
        assertThat(afterNext.currentTeamId()).isEqualTo(t2);

        // Wrong answer wraps around from Beta back to Gamma
        gameService.selectQuestion(gameId, q2Id);
        GameSnapshot wrapped = gameService.returnToBoard(gameId, true);
        assertThat(wrapped.currentTeamId()).isEqualTo(t3);

        // Manual override to Beta
        GameSnapshot overridden = gameService.setCurrentTurn(gameId, t2);
        assertThat(overridden.currentTeamId()).isEqualTo(t2);
        assertThatThrownBy(() -> gameService.setCurrentTurn(gameId, 99999L))
                .isInstanceOf(NotFoundException.class);

        // Finish clears currentTeamId
        GameSnapshot finished = gameService.finish(gameId);
        assertThat(finished.currentTeamId()).isNull();
    }

    @Test
    void assignsTurnWhenFirstTeamAddedMidGame() {
        Quiz quiz = saveQuizWithTwoMcQuestions();
        Long gameId = gameService.createGame(quiz.getId(), GameMode.TEAMS).id();
        GameSnapshot started = gameService.start(gameId);
        assertThat(started.currentTeamId()).isNull();

        GameSnapshot firstTeam = gameService.addTeam(gameId, "Late Alpha");
        Long t1 = firstTeam.teams().get(0).id();
        assertThat(firstTeam.currentTeamId()).isEqualTo(t1);

        GameSnapshot secondTeam = gameService.addTeam(gameId, "Late Beta");
        assertThat(secondTeam.currentTeamId()).isEqualTo(t1);
    }

    @Test
    void assignsAndUpdatesTeamColorsAndTracksQuestionAttemptHistory() {
        Quiz quiz = saveQuizWithTwoMcQuestions();
        Long q1Id = quiz.getCategories().getFirst().getQuestions().get(0).getId();
        Long gameId = gameService.createGame(quiz.getId(), GameMode.TEAMS).id();

        GameSnapshot s1 = gameService.addTeam(gameId, "Alpha");
        Long t1 = s1.teams().get(0).id();
        assertThat(s1.teams().get(0).color()).isEqualTo(TeamColor.RED);

        GameSnapshot s2 = gameService.addTeam(gameId, "Beta", TeamColor.PURPLE);
        Long t2 = s2.teams().get(1).id();
        assertThat(s2.teams().get(1).color()).isEqualTo(TeamColor.PURPLE);

        // Next auto-assigned color skips RED and PURPLE, picking BLUE
        GameSnapshot s3 = gameService.addTeam(gameId, "Gamma");
        Long t3 = s3.teams().get(2).id();
        assertThat(s3.teams().get(2).color()).isEqualTo(TeamColor.BLUE);

        // Update color in LOBBY
        GameSnapshot recoloredLobby = gameService.updateTeamColor(gameId, t1, TeamColor.TEAL);
        assertThat(recoloredLobby.teams().get(0).color()).isEqualTo(TeamColor.TEAL);
        // Idempotent update does not increment seq
        GameSnapshot unchanged = gameService.updateTeamColor(gameId, t1, TeamColor.TEAL);
        assertThat(unchanged.seq()).isEqualTo(recoloredLobby.seq());

        // Start game -> t1 turn -> wrong try -> t2 turn -> wrong try -> t3 turn -> correct reveal
        gameService.start(gameId);
        // Update color while RUNNING is allowed
        GameSnapshot recoloredRunning = gameService.updateTeamColor(gameId, t2, TeamColor.ORANGE);
        assertThat(recoloredRunning.teams().get(1).color()).isEqualTo(TeamColor.ORANGE);

        gameService.selectQuestion(gameId, q1Id);
        gameService.returnToBoard(gameId, true); // t1 wrong

        gameService.selectQuestion(gameId, q1Id);
        GameSnapshot afterTwoWrongs = gameService.returnToBoard(gameId, true); // t2 wrong
        var openTile = afterTwoWrongs.board().getFirst().tiles().get(0);
        assertThat(openTile.solvedByTeamId()).isNull();
        assertThat(openTile.attempts()).containsExactly(
                new QuestionAttemptView(t1, false),
                new QuestionAttemptView(t2, false));

        gameService.selectQuestion(gameId, q1Id);
        GameSnapshot revealed = gameService.reveal(gameId); // t3 solves
        var solvedTile = revealed.board().getFirst().tiles().get(0);
        assertThat(solvedTile.solvedByTeamId()).isEqualTo(t3);
        assertThat(solvedTile.attempts()).containsExactly(
                new QuestionAttemptView(t1, false),
                new QuestionAttemptView(t2, false),
                new QuestionAttemptView(t3, true));

        PlayerQuestionDetail detail = gameService.getPlayerQuestion(gameId, q1Id);
        assertThat(detail.attempts()).containsExactly(
                new QuestionAttemptView(t1, false),
                new QuestionAttemptView(t2, false),
                new QuestionAttemptView(t3, true));

        gameService.finish(gameId);
        assertThatThrownBy(() -> gameService.updateTeamColor(gameId, t1, TeamColor.PINK))
                .isInstanceOf(BadRequestException.class);
    }
}
