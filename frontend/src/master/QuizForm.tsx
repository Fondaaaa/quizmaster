import { useState, type FormEvent } from 'react'
import { ApiClientError } from '../shared/api'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type { QuestionKind, QuizRequest } from '../shared/types'

export interface QuizFormInitialValues {
  name: string
  description: string | null
  type: QuestionKind
  defaultPoints: number
}

interface QuizFormProps {
  initialValues?: QuizFormInitialValues
  submitLabel: string
  isSubmitting: boolean
  error: Error | null
  onSubmit: (request: QuizRequest) => void
  onCancel?: () => void
}

const DEFAULT_VALUES: QuizFormInitialValues = {
  name: '',
  description: '',
  type: 'MULTIPLE_CHOICE',
  defaultPoints: 1,
}

const INPUT_CLASSES =
  'rounded-base border border-border bg-surface px-2.5 py-2 text-text'

export function QuizForm({
  initialValues = DEFAULT_VALUES,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  onCancel,
}: QuizFormProps) {
  const [name, setName] = useState(initialValues.name)
  const [description, setDescription] = useState(initialValues.description ?? '')
  const [type, setType] = useState<QuestionKind>(initialValues.type)
  const [defaultPoints, setDefaultPoints] = useState(
    String(initialValues.defaultPoints),
  )

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedPoints = Number.parseInt(defaultPoints, 10)
    onSubmit({
      name: name.trim(),
      description: description.trim() === '' ? null : description.trim(),
      type,
      settings: {
        defaultPoints:
          Number.isNaN(parsedPoints) || parsedPoints < 0 ? 1 : parsedPoints,
      },
    })
  }

  const errorDetails =
    error instanceof ApiClientError && error.details.length > 0
      ? error.details
      : undefined

  return (
    <form className="flex flex-col gap-3.5" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-semibold text-text" htmlFor="quiz-name">
          Quiz Name
        </label>
        <input
          id="quiz-name"
          className={INPUT_CLASSES}
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. World Geography"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label
          className="text-sm font-semibold text-text"
          htmlFor="quiz-description"
        >
          Description
        </label>
        <textarea
          id="quiz-description"
          className={`${INPUT_CLASSES} min-h-16 resize-y`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional description"
        />
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label
            className="text-sm font-semibold text-text"
            htmlFor="quiz-type"
          >
            Default Question Type
          </label>
          <select
            id="quiz-type"
            className={INPUT_CLASSES}
            value={type}
            onChange={(e) => setType(e.target.value as QuestionKind)}
          >
            <option value="MULTIPLE_CHOICE">Multiple Choice</option>
            <option value="OPEN">Open</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            className="text-sm font-semibold text-text"
            htmlFor="quiz-default-points"
          >
            Default Points
          </label>
          <input
            id="quiz-default-points"
            className={INPUT_CLASSES}
            type="number"
            min={0}
            step={1}
            required
            value={defaultPoints}
            onChange={(e) => setDefaultPoints(e.target.value)}
          />
        </div>
      </div>

      {error && <ErrorAlert details={errorDetails}>{error.message}</ErrorAlert>}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button
            variant="secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
