import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createGame, listActiveGames } from '../../shared/api'
import {
  gameQueryKey,
  mergeGameSnapshot,
} from '../../shared/hooks/useGameState'
import type { CreateGameRequest, GameSnapshot } from '../../shared/types'
import { gameKeys } from './queryKeys'

export function useActiveGames() {
  return useQuery({
    queryKey: gameKeys.active,
    queryFn: listActiveGames,
  })
}

export function useCreateGame() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: CreateGameRequest) => createGame(body),
    onSuccess: (created) => {
      queryClient.setQueryData<GameSnapshot>(
        gameQueryKey(created.id, 'master'),
        (current) => mergeGameSnapshot(current, created),
      )
      void queryClient.invalidateQueries({ queryKey: gameKeys.active })
    },
  })
}
