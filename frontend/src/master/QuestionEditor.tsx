import { useRef, useState, type FormEvent } from 'react'
import { ApiClientError } from '../shared/api'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type {
  McOption,
  MediaRole,
  QuestionKind,
  QuestionRequest,
  QuestionResponse,
} from '../shared/types'

const ACCEPTED_MEDIA_EXTENSIONS =
  '.png,.jpg,.jpeg,.webp,.gif,.mp3,.ogg,.wav,.m4a,.mp4,.webm'

const INPUT_CLASSES =
  'rounded-base border border-border bg-surface px-2.5 py-2 text-text'

export interface PendingMediaItem {
  id: string
  file: File
  role: MediaRole
}

interface QuestionEditorProps {
  quizDefaultType: QuestionKind
  quizDefaultPoints: number
  initialValues?: QuestionResponse
  submitLabel: string
  isSubmitting: boolean
  error: Error | null
  onSubmit: (
    request: QuestionRequest,
    pendingMedia: PendingMediaItem[],
  ) => void
  onCancel: () => void
}

function suggestNextOptionId(existing: McOption[]): string {
  const used = new Set(existing.map((opt) => opt.id.trim().toLowerCase()))
  for (let code = 97; code <= 122; code += 1) {
    const letter = String.fromCharCode(code)
    if (!used.has(letter)) {
      return letter
    }
  }
  let counter = existing.length + 1
  while (used.has(`opt${counter}`)) {
    counter += 1
  }
  return `opt${counter}`
}

export function QuestionEditor({
  quizDefaultType,
  quizDefaultPoints,
  initialValues,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  onCancel,
}: QuestionEditorProps) {
  const [text, setText] = useState(initialValues?.text ?? '')
  const [type, setType] = useState<string>(initialValues?.type ?? '')
  const [points, setPoints] = useState(
    initialValues ? String(initialValues.points) : '',
  )
  const [explanation, setExplanation] = useState(
    initialValues?.explanation ?? '',
  )
  const [options, setOptions] = useState<McOption[]>(
    initialValues ? initialValues.options.map((opt) => ({ ...opt })) : [],
  )
  const [mediaRole, setMediaRole] = useState<MediaRole>('QUESTION')
  const [pendingMedia, setPendingMedia] = useState<PendingMediaItem[]>([])
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  function handleQueueMedia(files: FileList | null) {
    if (!files || files.length === 0) {
      return
    }
    const added: PendingMediaItem[] = Array.from(files).map((file, idx) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${idx}`,
      file,
      role: mediaRole,
    }))
    setPendingMedia((prev) => [...prev, ...added])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function handlePendingMediaRoleChange(id: string, role: MediaRole) {
    setPendingMedia((prev) =>
      prev.map((item) => (item.id === id ? { ...item, role } : item)),
    )
  }

  function handleRemovePendingMedia(id: string) {
    setPendingMedia((prev) => prev.filter((item) => item.id !== id))
  }

  function handleAddOption() {
    setOptions((prev) => [
      ...prev,
      { id: suggestNextOptionId(prev), text: '', correct: false },
    ])
  }

  function handleOptionChange(index: number, patch: Partial<McOption>) {
    setOptions((prev) =>
      prev.map((opt, idx) => (idx === index ? { ...opt, ...patch } : opt)),
    )
  }

  function handleRemoveOption(index: number) {
    setOptions((prev) => prev.filter((_, idx) => idx !== index))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedPoints = points.trim()
    const parsedPoints =
      trimmedPoints === '' ? null : Number.parseInt(trimmedPoints, 10)

    const request: QuestionRequest = {
      text: text.trim(),
      type: type === '' ? null : (type as QuestionKind),
      explanation: explanation.trim() === '' ? null : explanation.trim(),
      points:
        parsedPoints === null || Number.isNaN(parsedPoints)
          ? null
          : parsedPoints,
      options: options.map((opt) => ({
        id: opt.id.trim(),
        text: opt.text.trim(),
        correct: opt.correct,
      })),
    }

    onSubmit(request, pendingMedia)
  }

  const errorDetails =
    error instanceof ApiClientError && error.details.length > 0
      ? error.details
      : undefined

  const idPrefix = initialValues ? `q-${initialValues.id}` : 'q-new'

  return (
    <form className="flex flex-col gap-3.5" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-1">
        <label
          className="text-sm font-semibold text-text"
          htmlFor={`${idPrefix}-text`}
        >
          Question Text
        </label>
        <textarea
          id={`${idPrefix}-text`}
          className={`${INPUT_CLASSES} min-h-16 resize-y`}
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter the question prompt"
        />
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label
            className="text-sm font-semibold text-text"
            htmlFor={`${idPrefix}-type`}
          >
            Question Type
          </label>
          <select
            id={`${idPrefix}-type`}
            className={INPUT_CLASSES}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">Inherit quiz default ({quizDefaultType})</option>
            <option value="MULTIPLE_CHOICE">Multiple Choice</option>
            <option value="OPEN">Open</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            className="text-sm font-semibold text-text"
            htmlFor={`${idPrefix}-points`}
          >
            Points
          </label>
          <input
            id={`${idPrefix}-points`}
            className={INPUT_CLASSES}
            type="number"
            min={0}
            step={1}
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            placeholder={`Default (${quizDefaultPoints})`}
          />
          <span className="text-xs text-text-muted">
            Leave blank to use quiz default ({quizDefaultPoints} pts).
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label
          className="text-sm font-semibold text-text"
          htmlFor={`${idPrefix}-explanation`}
        >
          Explanation
        </label>
        <textarea
          id={`${idPrefix}-explanation`}
          className={`${INPUT_CLASSES} min-h-16 resize-y`}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Optional explanation shown on reveal"
        />
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-text">
            Options / Accepted Answers
          </span>
          <Button variant="secondary" size="sm" onClick={handleAddOption}>
            + Add Option
          </Button>
        </div>

        {options.length === 0 ? (
          <div className="rounded-base border border-dashed border-border px-3.5 py-2.5 text-sm text-text-muted">
            No options yet. Click <strong>+ Add Option</strong> to add choices
            or accepted answers.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {options.map((opt, index) => (
              <div
                key={index}
                className="grid grid-cols-[4rem_1fr] items-center gap-2 sm:grid-cols-[4.5rem_1fr_auto_auto]"
              >
                <input
                  type="text"
                  className="w-full rounded-base border border-border bg-surface px-2 py-2 font-mono text-sm text-text"
                  required
                  aria-label={`Option ${index + 1} ID`}
                  value={opt.id}
                  onChange={(e) =>
                    handleOptionChange(index, { id: e.target.value })
                  }
                  placeholder="id"
                />
                <input
                  type="text"
                  className={INPUT_CLASSES}
                  required
                  aria-label={`Option ${index + 1} text`}
                  value={opt.text}
                  onChange={(e) =>
                    handleOptionChange(index, { text: e.target.value })
                  }
                  placeholder="Option text"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-sm text-text">
                  <input
                    type="checkbox"
                    checked={opt.correct}
                    onChange={(e) =>
                      handleOptionChange(index, { correct: e.target.checked })
                    }
                  />
                  Correct
                </label>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleRemoveOption(index)}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {!initialValues && (
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-text">
            Media (optional)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="New media role"
              className={INPUT_CLASSES}
              value={mediaRole}
              onChange={(e) => setMediaRole(e.target.value as MediaRole)}
            >
              <option value="QUESTION">Question media</option>
              <option value="ANSWER">Answer media (reveal only)</option>
            </select>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              aria-label="Attach media files"
              className="min-w-[180px] flex-1 text-sm text-text-muted"
              accept={ACCEPTED_MEDIA_EXTENSIONS}
              onChange={(e) => handleQueueMedia(e.target.files)}
            />
          </div>
          <span className="text-xs text-text-muted">
            Selected files will be uploaded automatically when you save the
            question.
          </span>
          {pendingMedia.length > 0 && (
            <ul className="mt-1 flex list-none flex-col gap-2 p-0">
              {pendingMedia.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-base border border-border bg-surface-subtle px-2.5 py-2 text-sm"
                >
                  <span className="min-w-[120px] flex-1 truncate">
                    {item.file.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Role for ${item.file.name}`}
                      className="rounded-base border border-border bg-surface px-2 py-1 text-sm text-text"
                      value={item.role}
                      onChange={(e) =>
                        handlePendingMediaRoleChange(
                          item.id,
                          e.target.value as MediaRole,
                        )
                      }
                    >
                      <option value="QUESTION">QUESTION</option>
                      <option value="ANSWER">ANSWER</option>
                    </select>
                    <Button
                      variant="danger"
                      size="xs"
                      onClick={() => handleRemovePendingMedia(item.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {error && <ErrorAlert details={errorDetails}>{error.message}</ErrorAlert>}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
