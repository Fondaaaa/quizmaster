import { useQuery } from '@tanstack/react-query'
import { getMasterGameQuestions } from '../../shared/api'
import type { QuestionView } from '../../shared/types'
import { gameKeys } from './queryKeys'

export function useMasterGameQuestions(gameId: number) {
  return useQuery({
    queryKey: gameKeys.questions(gameId),
    queryFn: () => getMasterGameQuestions(gameId),
    staleTime: Infinity,
    select: (questions: QuestionView[]) => {
      const byId = new Map<number, QuestionView>()
      for (const question of questions) {
        byId.set(question.id, question)
      }
      return byId
    },
  })
}
