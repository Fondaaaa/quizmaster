import { useState, type FormEvent } from 'react'
import { ApiClientError } from '../shared/api'
import type {
  McOption,
  QuestionKind,
  QuestionRequest,
  QuestionResponse,
} from '../shared/types'
import styles from './QuestionEditor.module.css'

interface QuestionEditorProps {
  quizDefaultType: QuestionKind
  quizDefaultPoints: number
  initialValues?: QuestionResponse
  submitLabel: string
  isSubmitting: boolean
  error: Error | null
  onSubmit: (request: QuestionRequest) => void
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

  function handleAddOption() {
    setOptions((prev) => [
      ...prev,
      { id: suggestNextOptionId(prev), text: '', correct: false },
    ])
  }

  function handleOptionChange(
    index: number,
    patch: Partial<McOption>,
  ) {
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

    onSubmit(request)
  }

  const errorDetails =
    error instanceof ApiClientError && error.details.length > 0
      ? error.details
      : null

  const idPrefix = initialValues ? `q-${initialValues.id}` : 'q-new'

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${idPrefix}-text`}>
          Question Text
        </label>
        <textarea
          id={`${idPrefix}-text`}
          className={styles.textarea}
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter the question prompt"
        />
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${idPrefix}-type`}>
            Question Type
          </label>
          <select
            id={`${idPrefix}-type`}
            className={styles.select}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">Inherit quiz default ({quizDefaultType})</option>
            <option value="MULTIPLE_CHOICE">Multiple Choice</option>
            <option value="OPEN">Open</option>
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${idPrefix}-points`}>
            Points
          </label>
          <input
            id={`${idPrefix}-points`}
            className={styles.input}
            type="number"
            min={0}
            step={1}
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            placeholder={`Default (${quizDefaultPoints})`}
          />
          <span className={styles.hint}>
            Leave blank to use quiz default ({quizDefaultPoints} pts).
          </span>
        </div>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${idPrefix}-explanation`}>
          Explanation
        </label>
        <textarea
          id={`${idPrefix}-explanation`}
          className={styles.textarea}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Optional explanation shown on reveal"
        />
      </div>

      <div className={styles.field}>
        <div className={styles.optionsHeader}>
          <span className={styles.label}>Options / Accepted Answers</span>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={handleAddOption}
          >
            + Add Option
          </button>
        </div>

        {options.length === 0 ? (
          <div className={styles.emptyOptions}>
            No options yet. Click <strong>+ Add Option</strong> to add choices
            or accepted answers.
          </div>
        ) : (
          <div className={styles.optionsList}>
            {options.map((opt, index) => (
              <div key={index} className={styles.optionRow}>
                <input
                  type="text"
                  className={styles.optionId}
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
                  className={styles.input}
                  required
                  aria-label={`Option ${index + 1} text`}
                  value={opt.text}
                  onChange={(e) =>
                    handleOptionChange(index, { text: e.target.value })
                  }
                  placeholder="Option text"
                />
                <label className={styles.correctLabel}>
                  <input
                    type="checkbox"
                    checked={opt.correct}
                    onChange={(e) =>
                      handleOptionChange(index, { correct: e.target.checked })
                    }
                  />
                  Correct
                </label>
                <button
                  type="button"
                  className={styles.removeBtn}
                  onClick={() => handleRemoveOption(index)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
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
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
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
