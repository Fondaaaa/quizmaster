import { useRef, useState, type FormEvent } from 'react'
import { ApiClientError } from '../shared/api'
import { MediaPreview } from '../shared/components/MediaPreview'
import type { MediaResponse, MediaRole } from '../shared/types'
import { useDeleteMedia, useUploadMedia } from './hooks/useMediaMutations'
import styles from './QuestionMediaPanel.module.css'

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
    <div className={styles.section}>
      <div className={styles.header}>
        <h4 className={styles.title}>Media ({media.length})</h4>
      </div>

      {media.length > 0 && (
        <ul className={styles.grid}>
          {media.map((item) => (
            <li key={item.id} className={styles.card}>
              <div className={styles.cardMeta}>
                <div className={styles.badges}>
                  <span
                    className={`${styles.badge} ${
                      item.role === 'ANSWER' ? styles.answerBadge : ''
                    }`}
                  >
                    {item.role}
                  </span>
                  <span className={styles.badge}>{item.kind}</span>
                </div>
                <button
                  type="button"
                  className={styles.deleteBtn}
                  disabled={deleteMutation.isPending}
                  onClick={() => handleDelete(item)}
                >
                  Delete
                </button>
              </div>
              <MediaPreview media={item} />
            </li>
          ))}
        </ul>
      )}

      <form className={styles.uploadForm} onSubmit={handleUpload}>
        <select
          aria-label="Media role"
          className={styles.select}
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
          className={styles.fileInput}
          accept={ACCEPTED_EXTENSIONS}
          onChange={(e) => {
            uploadMutation.reset()
            setSelectedFile(e.target.files?.[0] ?? null)
          }}
        />

        <button
          type="submit"
          className={styles.uploadBtn}
          disabled={!selectedFile || uploadMutation.isPending}
        >
          {uploadMutation.isPending ? 'Uploading...' : 'Upload'}
        </button>
      </form>

      {uploadError && (
        <div className={styles.errorBox} role="alert">
          <div>{uploadError.summary}</div>
          {uploadError.details.length > 0 && (
            <ul className={styles.errorList}>
              {uploadError.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {deleteMutation.error && (
        <div className={styles.errorBox} role="alert">
          Failed to delete media: {deleteMutation.error.message}
        </div>
      )}
    </div>
  )
}
