import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteMedia, uploadMedia } from '../../shared/api'
import type { MediaRole } from '../../shared/types'
import { quizKeys } from './queryKeys'

export function useUploadMedia(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      questionId,
      file,
      role,
    }: {
      questionId: number
      file: File
      role?: MediaRole
    }) => uploadMedia(questionId, file, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) })
    },
  })
}

export function useDeleteMedia(quizId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (mediaId: number) => deleteMedia(mediaId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) })
    },
  })
}
