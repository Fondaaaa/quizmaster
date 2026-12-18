import { useRef, useState, type FormEvent } from 'react'
import { ApiClientError } from '../shared/api'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { MediaPreview } from '../shared/components/MediaPreview'
import type { MediaResponse, MediaRole } from '../shared/types'
import { useDeleteMedia, useUploadMedia } from './hooks/useMediaMutations'

const ACCEPTED_EXTENSIONS =
  '.png,.jpg,.jpeg,.webp,.gif,.mp3,.ogg,.wav,.m4a,.mp4,.webm'

interface QuestionMediaPanelProps {
  quizId: number
  questionId: number
  media: MediaResponse[]
}

function formatUploadError(error: Error): {
  summary: string
  details: string[]
} {
  if (error instanceof ApiClientError) {
    if (error.status === 413) {
      return {
        summary: 'File is too large (exceeds the server upload limit).',
        details: error.details,
      }
    }
    return {
      summary: error.message,
      details: error.details,
    }
  }
  return { summary: error.message, details: [] }
}

export function QuestionMediaPanel({
  quizId,
  questionId,
  media,
}: QuestionMediaPanelProps) {
  const [role, setRole] = useState<MediaRole>('QUESTION')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const uploadMutation = useUploadMedia(quizId)
  const deleteMutation = useDeleteMedia(quizId)

  function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedFile) {
      return
    }
    uploadMutation.mutate(
      { questionId, file: selectedFile, role },
      {
        onSuccess: () => {
          setSelectedFile(null)
          if (fileInputRef.current) {
            fileInputRef.current.value = ''
          }
        },
      },
    )
  }

  function handleDelete(item: MediaResponse) {
    const confirmed = window.confirm(
      `Remove this ${item.kind.toLowerCase()} (${item.role.toLowerCase()})?`,
    )
    if (!confirmed) {
      return
    }
    deleteMutation.mutate(item.id)
  }

  const uploadError = uploadMutation.error
    ? formatUploadError(uploadMutation.error)
    : null

  return (
    <div className="mt-3.5 border-t border-border pt-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
          Media ({media.length})
        </h4>
      </div>

      {media.length > 0 && (
        <ul className="mb-3 grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3 p-0">
          {media.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-2 rounded-base border border-border bg-surface-subtle p-2.5"
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className={
                      item.role === 'ANSWER'
                        ? 'inline-block rounded border border-success bg-success-bg px-1.5 py-0.5 text-[0.72rem] font-semibold text-success'
                        : 'inline-block rounded border border-border bg-surface px-1.5 py-0.5 text-[0.72rem] font-semibold text-text'
                    }
                  >
                    {item.role}
                  </span>
                  <span className="inline-block rounded border border-border bg-surface px-1.5 py-0.5 text-[0.72rem] font-semibold text-text">
                    {item.kind}
                  </span>
                </div>
                <Button
                  variant="danger"
                  size="xs"
                  disabled={deleteMutation.isPending}
                  onClick={() => handleDelete(item)}
                >
                  Delete
                </Button>
              </div>
              <MediaPreview media={item} />
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={handleUpload}
      >
        <select
          aria-label="Media role"
          className="rounded-base border border-border bg-surface px-2.5 py-1.5 text-sm text-text"
          value={role}
          onChange={(e) => setRole(e.target.value as MediaRole)}
        >
          <option value="QUESTION">Question media</option>
          <option value="ANSWER">Answer media (reveal only)</option>
        </select>

        <input
          ref={fileInputRef}
          type="file"
          aria-label="Upload media file"
          className="min-w-[180px] flex-1 text-sm text-text-muted"
          accept={ACCEPTED_EXTENSIONS}
          onChange={(e) => {
            uploadMutation.reset()
            setSelectedFile(e.target.files?.[0] ?? null)
          }}
        />

        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={!selectedFile || uploadMutation.isPending}
        >
          {uploadMutation.isPending ? 'Uploading...' : 'Upload'}
        </Button>
      </form>

      {uploadError && (
        <ErrorAlert details={uploadError.details} className="mt-2">
          {uploadError.summary}
        </ErrorAlert>
      )}

      {deleteMutation.error && (
        <ErrorAlert className="mt-2">
          Failed to delete media: {deleteMutation.error.message}
        </ErrorAlert>
      )}
    </div>
  )
}
