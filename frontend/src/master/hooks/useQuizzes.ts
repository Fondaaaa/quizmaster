import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createQuiz, deleteQuiz, listQuizzes } from '../../shared/api'
import type { QuizRequest } from '../../shared/types'
import { quizKeys } from './queryKeys'

export function useQuizzes() {
  return useQuery({
    queryKey: quizKeys.all,
    queryFn: listQuizzes,
  })
}

export function useCreateQuiz() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: QuizRequest) => createQuiz(body),
    onSuccess: (created) => {
      queryClient.setQueryData(quizKeys.detail(created.id), created)
      void queryClient.invalidateQueries({ queryKey: quizKeys.all })
    },
  })
}

export function useDeleteQuiz() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => deleteQuiz(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: quizKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: quizKeys.all })
    },
  })
}
