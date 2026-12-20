package com.fonda.quizmaster.game;

import com.fonda.quizmaster.quiz.MediaRole;
import com.fonda.quizmaster.quiz.Quiz;
import com.fonda.quizmaster.quiz.QuizRepository;
import com.fonda.quizmaster.types.PlayerViewContext;
import com.fonda.quizmaster.types.QuestionType;
import com.fonda.quizmaster.types.QuestionTypeRegistry;
import com.fonda.quizmaster.types.QuestionView;
import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.ForbiddenException;
import com.fonda.quizmaster.web.NotFoundException;
import com.fonda.quizmaster.web.dto.BoardCategoryView;
import com.fonda.quizmaster.web.dto.BoardTileView;
import com.fonda.quizmaster.web.dto.GameSnapshot;
import com.fonda.quizmaster.web.dto.GameSummary;
import com.fonda.quizmaster.web.dto.PlayerQuestionDetail;
import com.fonda.quizmaster.web.dto.QuestionAttemptView;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
@Transactional
public class GameService {

    private final GameRepository games;
    private final TeamRepository teams;
    private final GameEventRepository events;
    private final QuizRepository quizzes;
    private final QuestionTypeRegistry typeRegistry;
    private final List<GameUpdateListener> listeners;

    public GameService(
            GameRepository games,
            TeamRepository teams,
            GameEventRepository events,
            QuizRepository quizzes,
            QuestionTypeRegistry typeRegistry,
            List<GameUpdateListener> listeners) {
        this.games = games;
        this.teams = teams;
        this.events = events;
        this.quizzes = quizzes;
        this.typeRegistry = typeRegistry;
        this.listeners = List.copyOf(listeners);
    }

    public GameSnapshot createGame(Long quizId, GameMode mode) {
        Quiz quiz = quizzes.findById(quizId)
                .orElseThrow(() -> new NotFoundException("Quiz not found: " + quizId));
        boolean hasQuestions = quiz.getCategories().stream()
                .anyMatch(c -> !c.getQuestions().isEmpty());
        if (!hasQuestions) {
            throw new BadRequestException("Cannot create a game for a quiz with no questions");
        }

        QuizSnapshot quizSnapshot = QuizSnapshot.from(quiz);
        Game game = games.saveAndFlush(new Game(quiz.getId(), mode));
        GameState state = appendAndApply(game, null, new GameEventPayload.GameCreated(quizSnapshot, mode));
        return notifyAndReturnMaster(state);
    }

    public GameSnapshot addTeam(Long gameId, String name) {
        return addTeam(gameId, name, null);
    }

    public GameSnapshot addTeam(Long gameId, String name, TeamColor requestedColor) {
        String trimmed = name == null ? "" : name.trim();
        if (trimmed.isEmpty()) {
            throw new BadRequestException("Team name must not be blank");
        }

        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() == GamePhase.FINISHED) {
            throw new BadRequestException("Cannot add a team to a finished game");
        }
        if (teams.existsByGameIdAndNameIgnoreCase(gameId, trimmed)) {
            throw new BadRequestException("Team name already exists in this game: " + trimmed);
        }

        TeamColor color = requestedColor != null ? requestedColor : TeamColor.nextUnused(state.teams());
        Team team = teams.saveAndFlush(new Team(gameId, trimmed, color));
        GameState next = appendAndApply(
                game, state, new GameEventPayload.TeamCreated(team.getId(), team.getName(), color));
        if (next.status() == GameStatus.RUNNING && next.currentTeamId() == null) {
            next = appendAndApply(game, next, new GameEventPayload.TurnChanged(team.getId()));
        }
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot updateTeamColor(Long gameId, Long teamId, TeamColor color) {
        if (color == null) {
            throw new BadRequestException("Team color must not be null");
        }
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() == GamePhase.FINISHED) {
            throw new BadRequestException("Cannot change team color on a finished game");
        }
        Team team = teams.findById(teamId)
                .filter(t -> t.getGameId().equals(gameId))
                .orElseThrow(() -> new NotFoundException("Team not found: " + teamId));
        boolean unchanged = state.teams().stream()
                .anyMatch(t -> t.id().equals(teamId) && color.equals(t.color()));
        if (unchanged && color.equals(team.getColor())) {
            return toMasterSnapshot(state);
        }

        team.setColor(color);
        teams.saveAndFlush(team);
        GameState next = appendAndApply(game, state, new GameEventPayload.TeamColorChanged(teamId, color));
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot removeTeam(Long gameId, Long teamId) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() != GamePhase.LOBBY) {
            throw new BadRequestException("Teams can only be removed in LOBBY");
        }
        Team team = teams.findById(teamId)
                .filter(t -> t.getGameId().equals(gameId))
                .orElseThrow(() -> new NotFoundException("Team not found: " + teamId));

        teams.delete(team);
        teams.flush();
        GameState next = appendAndApply(game, state, new GameEventPayload.TeamRemoved(teamId));
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot reorderTeams(Long gameId, List<Long> teamIds) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() != GamePhase.LOBBY) {
            throw new BadRequestException("Teams can only be reordered in LOBBY");
        }
        Set<Long> existing = state.teams().stream().map(TeamState::id).collect(Collectors.toSet());
        if (teamIds == null
                || teamIds.size() != existing.size()
                || !new HashSet<>(teamIds).equals(existing)) {
            throw new BadRequestException("teamIds must contain every team in this game exactly once");
        }
        GameState next = appendAndApply(game, state, new GameEventPayload.TeamsReordered(teamIds));
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot setCurrentTurn(Long gameId, Long teamId) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.status() != GameStatus.RUNNING) {
            throw new BadRequestException("Turn can only be changed while the game is running");
        }
        boolean teamExists = state.teams().stream().anyMatch(t -> t.id().equals(teamId));
        if (!teamExists) {
            throw new NotFoundException("Team not found: " + teamId);
        }
        if (teamId.equals(state.currentTeamId())) {
            return toMasterSnapshot(state);
        }
        GameState next = appendAndApply(game, state, new GameEventPayload.TurnChanged(teamId));
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot start(Long gameId) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() != GamePhase.LOBBY) {
            throw new BadRequestException("Game can only be started from LOBBY");
        }
        GameState next = appendAndApply(game, state, new GameEventPayload.BoardShown());
        if (!next.teams().isEmpty()) {
            next = appendAndApply(game, next, new GameEventPayload.TurnChanged(next.teams().getFirst().id()));
        }
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot selectQuestion(Long gameId, Long questionId) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() != GamePhase.BOARD) {
            throw new BadRequestException("Questions can only be selected from BOARD");
        }
        QuestionSnapshot question = state.quiz().findQuestion(questionId)
                .orElseThrow(() -> new NotFoundException("Question not found in this game: " + questionId));
        if (state.isRevealed(questionId)) {
            throw new BadRequestException("Question has already been revealed: " + questionId);
        }
        if (state.isExhausted(questionId)) {
            throw new BadRequestException("Question has no tries remaining: " + questionId);
        }
        if (BoardUnlockEvaluator.isLocked(state, question.position())) {
            String hint = BoardUnlockEvaluator.unlockHint(state, question.position());
            throw new BadRequestException("Question is locked (" + hint + "): " + questionId);
        }
        GameState next = appendAndApply(game, state, new GameEventPayload.QuestionOpened(questionId));
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot lock(Long gameId) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() != GamePhase.QUESTION_OPEN) {
            throw new BadRequestException("Question can only be locked from QUESTION_OPEN");
        }
        GameState next = appendAndApply(game, state, new GameEventPayload.QuestionLocked(state.currentQuestionId()));
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot reveal(Long gameId) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() != GamePhase.QUESTION_OPEN && state.phase() != GamePhase.LOCKED) {
            throw new BadRequestException("Question can only be revealed from QUESTION_OPEN or LOCKED");
        }
        QuestionSnapshot question = currentQuestion(state);
        GameState next = appendAndApply(
                game, state, new GameEventPayload.Revealed(question.id(), state.currentTeamId()));
        if (next.currentTeamId() != null) {
            next = appendAndApply(
                    game,
                    next,
                    new GameEventPayload.ScoreAdjusted(
                            next.currentTeamId(), question.points(), "Correct answer", question.id()));
        }
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot returnToBoard(Long gameId) {
        return returnToBoard(gameId, false);
    }

    public GameSnapshot returnToBoard(Long gameId, boolean recordTry) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() != GamePhase.QUESTION_OPEN
                && state.phase() != GamePhase.LOCKED
                && state.phase() != GamePhase.REVEAL) {
            throw new BadRequestException("Can only return to board from an active question");
        }
        if (recordTry && state.phase() == GamePhase.REVEAL) {
            throw new BadRequestException("Cannot record a wrong try after the question has been revealed");
        }
        boolean advanceTurn = state.phase() == GamePhase.REVEAL || recordTry;
        GameState current = state;
        if (recordTry) {
            current = appendAndApply(
                    game,
                    current,
                    new GameEventPayload.QuestionAttempted(state.currentQuestionId(), state.currentTeamId()));
        }
        GameState next = appendAndApply(game, current, new GameEventPayload.BoardShown());
        if (advanceTurn) {
            Long nextTeamId = nextTeamId(next.teams(), next.currentTeamId());
            if (nextTeamId != null && !nextTeamId.equals(next.currentTeamId())) {
                next = appendAndApply(game, next, new GameEventPayload.TurnChanged(nextTeamId));
            }
        }
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot adjustScore(Long gameId, Long teamId, int delta, String reason, Long questionId) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.status() != GameStatus.RUNNING) {
            throw new BadRequestException("Scores can only be adjusted while the game is running");
        }
        boolean teamExists = state.teams().stream().anyMatch(t -> t.id().equals(teamId));
        if (!teamExists) {
            throw new NotFoundException("Team not found: " + teamId);
        }
        GameState next = appendAndApply(
                game, state, new GameEventPayload.ScoreAdjusted(teamId, delta, reason, questionId));
        return notifyAndReturnMaster(next);
    }

    public GameSnapshot finish(Long gameId) {
        Game game = loadGame(gameId);
        GameState state = resumeState(game);
        if (state.phase() == GamePhase.FINISHED) {
            throw new BadRequestException("Game is already finished");
        }
        GameState next = appendAndApply(game, state, new GameEventPayload.GameFinished());
        return notifyAndReturnMaster(next);
    }

    @Transactional(readOnly = true)
    public List<GameSummary> listActiveGames() {
        return games.findByStatusInOrderByCreatedAtDesc(List.of(GameStatus.LOBBY, GameStatus.RUNNING)).stream()
                .map(game -> {
                    GameState state = resumeState(game);
                    return new GameSummary(
                            game.getId(),
                            state.quiz().name(),
                            state.status(),
                            state.mode(),
                            state.teams().size(),
                            game.getCreatedAt());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public GameSnapshot getPlayerSnapshot(Long gameId) {
        return toPlayerSnapshot(resumeState(loadGame(gameId)));
    }

    @Transactional(readOnly = true)
    public GameSnapshot getMasterSnapshot(Long gameId) {
        return toMasterSnapshot(resumeState(loadGame(gameId)));
    }

    @Transactional(readOnly = true)
    public PlayerQuestionDetail getPlayerQuestion(Long gameId, Long questionId) {
        GameState state = resumeState(loadGame(gameId));
        QuestionSnapshot question = state.quiz().findQuestion(questionId)
                .orElseThrow(() -> new NotFoundException("Question not found in this game: " + questionId));
        if (!state.isOpened(questionId)) {
            throw new ForbiddenException("Question has not been opened yet: " + questionId);
        }
        boolean revealed = state.isRevealed(questionId);
        QuestionType plugin = typeRegistry.get(question.type());
        QuestionView view = plugin.buildPlayerView(question, new PlayerViewContext(revealed, state.gameId()));
        String categoryName = state.quiz().findCategoryForQuestion(questionId)
                .map(CategorySnapshot::name)
                .orElse(null);
        return new PlayerQuestionDetail(
                question.id(),
                categoryName,
                view,
                state.triesFor(questionId),
                state.quiz().settings().maxTries(),
                revealed,
                state.isExhausted(questionId),
                toAttemptViews(state.attemptsFor(questionId)));
    }

    @Transactional(readOnly = true)
    public List<QuestionView> getMasterQuestions(Long gameId) {
        GameState state = resumeState(loadGame(gameId));
        return state.quiz().allQuestions().stream()
                .map(question -> typeRegistry.get(question.type()).buildMasterView(question))
                .toList();
    }

    @Transactional(readOnly = true)
    public boolean isMediaVisibleToPlayers(Long gameId, Long mediaId) {
        GameState state = resumeState(loadGame(gameId));
        for (QuestionSnapshot question : state.quiz().allQuestions()) {
            if (!state.isOpened(question.id())) {
                continue;
            }
            for (MediaRef media : question.media()) {
                if (media.id().equals(mediaId)) {
                    return media.role() == MediaRole.QUESTION || state.isRevealed(question.id());
                }
            }
        }
        return false;
    }

    private Game loadGame(Long gameId) {
        return games.findById(gameId)
                .orElseThrow(() -> new NotFoundException("Game not found: " + gameId));
    }

    private GameState resumeState(Game game) {
        GameState cached = game.getState();
        List<GameEvent> tail = cached == null
                ? events.findByGameIdOrderBySeqAsc(game.getId())
                : events.findByGameIdAndSeqGreaterThanOrderBySeqAsc(game.getId(), cached.lastSeq());
        return GameStateReducer.replay(cached, tail);
    }

    private GameState appendAndApply(Game game, GameState current, GameEventPayload payload) {
        int nextSeq = current == null ? 1 : current.lastSeq() + 1;
        GameEvent event = events.saveAndFlush(new GameEvent(game.getId(), nextSeq, payload, Instant.now()));
        GameState next = GameStateReducer.apply(current, event);
        game.setStatus(next.status());
        game.setState(next);
        games.saveAndFlush(game);
        return next;
    }

    private GameSnapshot notifyAndReturnMaster(GameState state) {
        GameSnapshot masterSnapshot = toMasterSnapshot(state);
        if (!listeners.isEmpty()) {
            GameSnapshot playerSnapshot = toPlayerSnapshot(state);
            Long gameId = state.gameId();
            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        listeners.forEach(l -> l.onGameUpdated(gameId, playerSnapshot, masterSnapshot));
                    }
                });
            } else {
                listeners.forEach(l -> l.onGameUpdated(gameId, playerSnapshot, masterSnapshot));
            }
        }
        return masterSnapshot;
    }

    private GameSnapshot toPlayerSnapshot(GameState state) {
        QuestionView questionView = null;
        if (state.currentQuestionId() != null) {
            QuestionSnapshot current = currentQuestion(state);
            QuestionType plugin = typeRegistry.get(current.type());
            PlayerViewContext ctx = new PlayerViewContext(state.phase() == GamePhase.REVEAL, state.gameId());
            questionView = plugin.buildPlayerView(current, ctx);
        }
        return toSnapshot(state, questionView);
    }

    private GameSnapshot toMasterSnapshot(GameState state) {
        QuestionView questionView = null;
        if (state.currentQuestionId() != null) {
            QuestionSnapshot current = currentQuestion(state);
            QuestionType plugin = typeRegistry.get(current.type());
            questionView = plugin.buildMasterView(current);
        }
        return toSnapshot(state, questionView);
    }

    private static GameSnapshot toSnapshot(GameState state, QuestionView questionView) {
        List<QuestionSnapshot> allQuestions = state.quiz().allQuestions();
        String currentCategoryName = state.quiz().findCategoryForQuestion(state.currentQuestionId())
                .map(CategorySnapshot::name)
                .orElse(null);

        Integer maxTries = state.quiz().settings().maxTries();
        List<BoardCategoryView> board = state.quiz().categories().stream()
                .map(c -> new BoardCategoryView(
                        c.id(),
                        c.name(),
                        c.description(),
                        c.questions().stream()
                                .map(q -> new BoardTileView(
                                        q.id(),
                                        q.position(),
                                        q.points(),
                                        state.isOpened(q.id()),
                                        state.isClosed(q.id()),
                                        state.isRevealed(q.id()),
                                        state.triesFor(q.id()),
                                        maxTries,
                                        BoardUnlockEvaluator.isLocked(state, q.position()),
                                        BoardUnlockEvaluator.unlockCondition(state, q.position()),
                                        state.solvedByTeamId(q.id()),
                                        toAttemptViews(state.attemptsFor(q.id()))))
                                .toList()))
                .toList();

        return new GameSnapshot(
                state.gameId(),
                state.quiz().name(),
                state.mode(),
                state.phase(),
                state.currentQuestionId(),
                state.closedCount(),
                allQuestions.size(),
                currentCategoryName,
                state.quiz().settings().pointScale(),
                board,
                state.teams(),
                state.currentTeamId(),
                questionView,
                state.lastSeq());
    }

    private static List<QuestionAttemptView> toAttemptViews(List<QuestionAttempt> attempts) {
        return attempts.stream()
                .map(a -> new QuestionAttemptView(a.teamId(), a.correct()))
                .toList();
    }

    private static Long nextTeamId(List<TeamState> teams, Long currentTeamId) {
        if (teams.isEmpty()) {
            return null;
        }
        for (int i = 0; i < teams.size(); i++) {
            if (teams.get(i).id().equals(currentTeamId)) {
                return teams.get((i + 1) % teams.size()).id();
            }
        }
        return teams.getFirst().id();
    }

    private static QuestionSnapshot currentQuestion(GameState state) {
        return state.quiz().findQuestion(state.currentQuestionId())
                .orElseThrow(() -> new IllegalStateException(
                        "Active question not found in quiz snapshot: " + state.currentQuestionId()));
    }
}
