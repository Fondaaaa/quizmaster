import { useState, type FormEvent } from 'react'
import { ApiClientError } from '../shared/api'
import type { QuestionKind, QuizRequest } from '../shared/types'
import styles from './QuizForm.module.css'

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
      : null

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="quiz-name">
          Quiz Name
        </label>
        <input
          id="quiz-name"
          className={styles.input}
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. World Geography"
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="quiz-description">
          Description
        </label>
        <textarea
          id="quiz-description"
          className={styles.textarea}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional description"
        />
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="quiz-type">
            Default Question Type
          </label>
          <select
            id="quiz-type"
            className={styles.select}
            value={type}
            onChange={(e) => setType(e.target.value as QuestionKind)}
          >
            <option value="MULTIPLE_CHOICE">Multiple Choice</option>
            <option value="OPEN">Open</option>
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="quiz-default-points">
            Default Points
          </label>
          <input
            id="quiz-default-points"
            className={styles.input}
            type="number"
            min={0}
            step={1}
            required
            value={defaultPoints}
            onChange={(e) => setDefaultPoints(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          <div>{error.message}</div>
          {errorDetails && (
            <ul className={styles.errorList}>
              {errorDetails.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className={styles.actions}>
        {onCancel && (
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className={styles.primaryBtn}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
