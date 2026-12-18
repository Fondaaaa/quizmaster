import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createCategory,
  deleteCategory,
  reorderCategories,
  updateCategory,
} from '../../shared/api'
import type {
  CategoryOrderRequest,
  CategoryRequest,
} from '../../shared/types'
import { quizKeys } from './queryKeys'

export function useCreateCategory(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: CategoryRequest) => createCategory(quizId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) })
      void queryClient.invalidateQueries({ queryKey: quizKeys.all })
    },
  })
}

export function useUpdateCategory(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: CategoryRequest }) =>
      updateCategory(id, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) })
    },
  })
}

export function useDeleteCategory(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (categoryId: number) => deleteCategory(categoryId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) })
      void queryClient.invalidateQueries({ queryKey: quizKeys.all })
    },
  })
}

export function useReorderCategories(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: CategoryOrderRequest) => reorderCategories(quizId, body),
    onSuccess: (updated) => {
      queryClient.setQueryData(quizKeys.detail(quizId), updated)
    },
  })
}
