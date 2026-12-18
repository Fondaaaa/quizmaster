import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createQuestion,
  deleteQuestion,
  reorderQuestions,
  updateQuestion,
} from '../../shared/api'
import type { OrderRequest, QuestionRequest } from '../../shared/types'
import { quizKeys } from './queryKeys'

export function useCreateQuestion(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      categoryId,
      body,
    }: {
      categoryId: number
      body: QuestionRequest
    }) => createQuestion(categoryId, body),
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

export function useReorderQuestions(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      categoryId,
      body,
    }: {
      categoryId: number
      body: OrderRequest
    }) => reorderQuestions(categoryId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) })
    },
  })
}
