import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  addTeam,
  adjustScore,
  finishGame,
  lockGame,
  removeTeam,
  reorderTeams,
  returnToBoard,
  revealGame,
  selectQuestion,
  setCurrentTurn,
  startGame,
  updateTeamColor,
} from '../../shared/api'
import {
  gameQueryKey,
  mergeGameSnapshot,
} from '../../shared/hooks/useGameState'
import type {
  GameSnapshot,
  ReturnToBoardRequest,
  ScoreAdjustmentRequest,
  SelectQuestionRequest,
  SetTurnRequest,
  TeamOrderRequest,
  TeamRequest,
  UpdateTeamColorRequest,
} from '../../shared/types'
import { gameKeys } from './queryKeys'

function applyMasterSnapshot(
  queryClient: QueryClient,
  gameId: number,
  snapshot: GameSnapshot,
  invalidateActive = false,
): void {
  queryClient.setQueryData<GameSnapshot>(
    gameQueryKey(gameId, 'master'),
    (current) => mergeGameSnapshot(current, snapshot),
  )
  if (invalidateActive) {
    void queryClient.invalidateQueries({ queryKey: gameKeys.active })
  }
}

export function useAddTeam(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: TeamRequest) => addTeam(gameId, body),
    onSuccess: (snapshot) =>
      applyMasterSnapshot(queryClient, gameId, snapshot, true),
  })
}

export function useUpdateTeamColor(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      teamId,
      color,
    }: {
      teamId: number
      color: UpdateTeamColorRequest['color']
    }) => updateTeamColor(gameId, teamId, { color }),
    onSuccess: (snapshot) => applyMasterSnapshot(queryClient, gameId, snapshot),
  })
}

export function useRemoveTeam(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (teamId: number) => removeTeam(gameId, teamId),
    onSuccess: (snapshot) =>
      applyMasterSnapshot(queryClient, gameId, snapshot, true),
  })
}

export function useReorderTeams(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: TeamOrderRequest) => reorderTeams(gameId, body),
    onSuccess: (snapshot) => applyMasterSnapshot(queryClient, gameId, snapshot),
  })
}

export function useSetCurrentTurn(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: SetTurnRequest) => setCurrentTurn(gameId, body),
    onSuccess: (snapshot) => applyMasterSnapshot(queryClient, gameId, snapshot),
  })
}

export function useStartGame(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => startGame(gameId),
    onSuccess: (snapshot) =>
      applyMasterSnapshot(queryClient, gameId, snapshot, true),
  })
}

export function useLockGame(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => lockGame(gameId),
    onSuccess: (snapshot) => applyMasterSnapshot(queryClient, gameId, snapshot),
  })
}

export function useRevealGame(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => revealGame(gameId),
    onSuccess: (snapshot) => applyMasterSnapshot(queryClient, gameId, snapshot),
  })
}

export function useSelectQuestion(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: SelectQuestionRequest) => selectQuestion(gameId, body),
    onSuccess: (snapshot) => applyMasterSnapshot(queryClient, gameId, snapshot),
  })
}

export function useReturnToBoard(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body?: ReturnToBoardRequest) => returnToBoard(gameId, body),
    onSuccess: (snapshot) => applyMasterSnapshot(queryClient, gameId, snapshot),
  })
}

export function useAdjustScore(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: ScoreAdjustmentRequest) => adjustScore(gameId, body),
    onSuccess: (snapshot) => applyMasterSnapshot(queryClient, gameId, snapshot),
  })
}

export function useFinishGame(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => finishGame(gameId),
    onSuccess: (snapshot) =>
      applyMasterSnapshot(queryClient, gameId, snapshot, true),
  })
}
