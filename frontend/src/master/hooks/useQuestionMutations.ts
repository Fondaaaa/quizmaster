import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createQuestion,
  deleteQuestion,
  updateQuestion,
} from '../../shared/api'
import type { QuestionRequest } from '../../shared/types'
import { quizKeys } from './queryKeys'

export function useCreateQuestion(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: QuestionRequest) => createQuestion(quizId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) })
      void queryClient.invalidateQueries({ queryKey: quizKeys.all })
    },
  })
}

export function useUpdateQuestion(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: QuestionRequest }) =>
      updateQuestion(id, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) })
    },
  })
}

export function useDeleteQuestion(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (questionId: number) => deleteQuestion(questionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) })
      void queryClient.invalidateQueries({ queryKey: quizKeys.all })
    },
  })
}
