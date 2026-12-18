import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { getMasterGame, getPlayerGame } from '../api'
import type { GameRole, GameSnapshot } from '../types'
import { subscribeGameSnapshots, type ConnectionStatus } from '../ws'

export function gameQueryKey(gameId: number, role: GameRole) {
  return ['game', role, gameId] as const
}

export function mergeGameSnapshot(
  current: GameSnapshot | undefined,
  incoming: GameSnapshot,
): GameSnapshot {
  if (current === undefined || incoming.seq > current.seq) {
    return incoming
  }
  return current
}

export interface UseGameStateResult {
  snapshot: GameSnapshot | undefined
  isLoading: boolean
  error: Error | null
  connectionStatus: ConnectionStatus
}

export function useGameState(
  gameId: number,
  role: GameRole,
): UseGameStateResult {
  const queryClient = useQueryClient()
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('connecting')

  const query = useQuery<GameSnapshot, Error>({
    queryKey: gameQueryKey(gameId, role),
    queryFn: () =>
      role === 'master' ? getMasterGame(gameId) : getPlayerGame(gameId),
  })

  useEffect(() => {
    const key = gameQueryKey(gameId, role)
    return subscribeGameSnapshots({
      gameId,
      role,
      onSnapshot: (incoming) => {
        queryClient.setQueryData<GameSnapshot>(key, (current) =>
          mergeGameSnapshot(current, incoming),
        )
      },
      onStatusChange: setConnectionStatus,
      onReconnect: () => {
        void queryClient.invalidateQueries({ queryKey: key })
      },
    })
  }, [gameId, role, queryClient])

  return {
    snapshot: query.data,
    isLoading: query.isLoading,
    error: query.error,
    connectionStatus,
  }
}
