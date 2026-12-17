import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getQuiz, reorderQuestions, updateQuiz } from '../../shared/api'
import type { OrderRequest, QuizRequest } from '../../shared/types'
import { quizKeys } from './queryKeys'

export function useQuizDetail(quizId: number) {
  return useQuery({
    queryKey: quizKeys.detail(quizId),
    queryFn: () => getQuiz(quizId),
  })
}

export function useUpdateQuiz(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: QuizRequest) => updateQuiz(quizId, body),
    onSuccess: (updated) => {
      queryClient.setQueryData(quizKeys.detail(quizId), updated)
      void queryClient.invalidateQueries({ queryKey: quizKeys.all })
    },
  })
}

export function useReorderQuestions(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: OrderRequest) => reorderQuestions(quizId, body),
    onSuccess: (updated) => {
      queryClient.setQueryData(quizKeys.detail(quizId), updated)
    },
  })
}
