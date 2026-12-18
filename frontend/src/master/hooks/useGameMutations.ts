import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  addTeam,
  adjustScore,
  finishGame,
  lockGame,
  nextQuestion,
  removeTeam,
  revealGame,
  startGame,
} from '../../shared/api'
import {
  gameQueryKey,
  mergeGameSnapshot,
} from '../../shared/hooks/useGameState'
import type {
  GameSnapshot,
  ScoreAdjustmentRequest,
  TeamRequest,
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

export function useRemoveTeam(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (teamId: number) => removeTeam(gameId, teamId),
    onSuccess: (snapshot) =>
      applyMasterSnapshot(queryClient, gameId, snapshot, true),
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

export function useNextQuestion(gameId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => nextQuestion(gameId),
    onSuccess: (snapshot) =>
      applyMasterSnapshot(
        queryClient,
        gameId,
        snapshot,
        snapshot.phase === 'FINISHED',
      ),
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
