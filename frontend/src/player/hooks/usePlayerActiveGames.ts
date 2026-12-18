import { useQuery } from '@tanstack/react-query'
import { listActiveGames } from '../../shared/api'

export const playerGameKeys = {
  active: ['player', 'games', 'active'] as const,
}

export function usePlayerActiveGames() {
  return useQuery({
    queryKey: playerGameKeys.active,
    queryFn: listActiveGames,
  })
}
