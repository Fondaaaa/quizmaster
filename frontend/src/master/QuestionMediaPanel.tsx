import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { MediaPreview } from '../shared/components/MediaPreview'
import { formatUploadError } from '../shared/error.util'
import type { MediaResponse, MediaRole } from '../shared/types'
import { useDeleteMedia, useUploadMedia } from './hooks/useMediaMutations'
import { ACCEPTED_MEDIA_EXTENSIONS } from './media.util'

interface QuestionMediaPanelProps {
  quizId: number
  questionId: number
  media: MediaResponse[]
}

export function QuestionMediaPanel({
  quizId,
  questionId,
  media,
}: QuestionMediaPanelProps) {
  const { t } = useTranslation()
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
      t('master.mediaPanel.confirmDelete', {
        kind: t(`media.kinds.${item.kind}`).toLowerCase(),
        role: t(`media.roles.${item.role}`).toLowerCase(),
      }),
    )
    if (!confirmed) {
      return
    }
    deleteMutation.mutate(item.id)
  }

  const uploadError = uploadMutation.error
    ? formatUploadError(uploadMutation.error, t)
    : null

  return (
    <div className="mt-3.5 border-t border-border pt-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
          {t('master.mediaPanel.heading', { count: media.length })}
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
                    {t(`media.roles.${item.role}`)}
                  </span>
                  <span className="inline-block rounded border border-border bg-surface px-1.5 py-0.5 text-[0.72rem] font-semibold text-text">
                    {t(`media.kinds.${item.kind}`)}
                  </span>
                </div>
                <Button
                  variant="danger"
                  size="xs"
                  disabled={deleteMutation.isPending}
                  onClick={() => handleDelete(item)}
                >
                  {t('common.delete')}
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
          aria-label={t('master.mediaPanel.roleAria')}
          className="rounded-base border border-border bg-surface px-2.5 py-1.5 text-sm text-text"
          value={role}
          onChange={(e) => setRole(e.target.value as MediaRole)}
        >
          <option value="QUESTION">{t('media.roleOptions.QUESTION')}</option>
          <option value="ANSWER">{t('media.roleOptions.ANSWER')}</option>
        </select>

        <input
          ref={fileInputRef}
          type="file"
          aria-label={t('master.mediaPanel.uploadFileAria')}
          className="min-w-[180px] flex-1 text-sm text-text-muted"
          accept={ACCEPTED_MEDIA_EXTENSIONS}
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
          {uploadMutation.isPending
            ? t('master.mediaPanel.uploading')
            : t('master.mediaPanel.upload')}
        </Button>
      </form>

      {uploadError && (
        <ErrorAlert details={uploadError.details} className="mt-2">
          {uploadError.summary}
        </ErrorAlert>
      )}

      {deleteMutation.error && (
        <ErrorAlert className="mt-2">
          {t('master.mediaPanel.deleteFailed', {
            message: deleteMutation.error.message,
          })}
        </ErrorAlert>
      )}
    </div>
  )
}
