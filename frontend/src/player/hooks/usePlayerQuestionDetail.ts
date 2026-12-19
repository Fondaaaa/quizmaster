import { useQuery } from '@tanstack/react-query'
import { getPlayerQuestion } from '../../shared/api'
import type { PlayerQuestionDetail } from '../../shared/types'

export function usePlayerQuestionDetail(
  gameId: number,
  questionId: number | null,
  seq: number,
) {
  return useQuery<PlayerQuestionDetail, Error>({
    queryKey: ['player', 'games', gameId, 'questions', questionId, seq],
    queryFn: () => getPlayerQuestion(gameId, questionId as number),
    enabled: questionId !== null,
    placeholderData: (previousData) =>
      previousData?.questionId === questionId ? previousData : undefined,
  })
}
