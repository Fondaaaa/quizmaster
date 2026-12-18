import { useState, type FormEvent } from 'react'
import { ApiClientError } from '../shared/api'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import type { QuizRequest, QuizSettings } from '../shared/types'

export interface QuizFormInitialValues {
  name: string
  description: string | null
  settings: QuizSettings
}

interface QuizFormProps {
  initialValues?: QuizFormInitialValues
  submitLabel: string
  isSubmitting: boolean
  error: Error | null
  onSubmit: (request: QuizRequest) => void
  onCancel?: () => void
}

type ShapePreset = 'freeform' | '1-5' | '100-500' | '100-1000' | 'custom'

const PRESET_SCALES: Record<Exclude<ShapePreset, 'custom'>, number[]> = {
  freeform: [],
  '1-5': [1, 2, 3, 4, 5],
  '100-500': [100, 200, 300, 400, 500],
  '100-1000': [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000],
}

const DEFAULT_VALUES: QuizFormInitialValues = {
  name: '',
  description: '',
  settings: { pointScale: [], strictShape: false },
}

const INPUT_CLASSES =
  'rounded-base border border-border bg-surface px-2.5 py-2 text-text'

function sameScale(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

function detectPreset(scale: number[]): ShapePreset {
  for (const [key, presetScale] of Object.entries(PRESET_SCALES) as [
    Exclude<ShapePreset, 'custom'>,
    number[],
  ][]) {
    if (sameScale(scale, presetScale)) {
      return key
    }
  }
  return 'custom'
}

function parseCustomScale(input: string): number[] | null {
  const parts = input
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
  if (parts.length === 0) {
    return null
  }
  const values: number[] = []
  for (const part of parts) {
    if (!/^\d+$/.test(part)) {
      return null
    }
    const num = Number.parseInt(part, 10)
    if (num < 1) {
      return null
    }
    values.push(num)
  }
  return values
}

export function QuizForm({
  initialValues = DEFAULT_VALUES,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  onCancel,
}: QuizFormProps) {
  const initialScale = initialValues.settings.pointScale
  const [name, setName] = useState(initialValues.name)
  const [description, setDescription] = useState(
    initialValues.description ?? '',
  )
  const [preset, setPreset] = useState<ShapePreset>(() =>
    detectPreset(initialScale),
  )
  const [customScale, setCustomScale] = useState(() =>
    initialScale.length > 0 ? initialScale.join(', ') : '100, 200, 300',
  )
  const [strictShape, setStrictShape] = useState(
    initialValues.settings.strictShape,
  )
  const [validationError, setValidationError] = useState<string | null>(null)

  function handlePresetChange(next: ShapePreset) {
    setPreset(next)
    setValidationError(null)
    if (next === 'freeform') {
      setStrictShape(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setValidationError(null)

    let pointScale: number[]
    if (preset === 'custom') {
      const parsed = parseCustomScale(customScale)
      if (!parsed) {
        setValidationError(
          'Custom point scale must be comma-separated positive integers (e.g. 100, 200, 300).',
        )
        return
      }
      pointScale = parsed
    } else {
      pointScale = PRESET_SCALES[preset]
    }

    onSubmit({
      name: name.trim(),
      description: description.trim() === '' ? null : description.trim(),
      settings: {
        pointScale,
        strictShape: pointScale.length > 0 && strictShape,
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

      <div className="flex flex-col gap-2 rounded-base border border-border bg-surface-subtle/50 p-3.5">
        <div className="flex flex-col gap-1">
          <label
            className="text-sm font-semibold text-text"
            htmlFor="quiz-shape-preset"
          >
            Category Shape (Point Scale)
          </label>
          <select
            id="quiz-shape-preset"
            className={INPUT_CLASSES}
            value={preset}
            onChange={(e) => handlePresetChange(e.target.value as ShapePreset)}
          >
            <option value="freeform">Freeform (no fixed scale)</option>
            <option value="1-5">1–5 (1, 2, 3, 4, 5)</option>
            <option value="100-500">100–500 (100, 200, 300, 400, 500)</option>
            <option value="100-1000">100–1000 (100, 200, ..., 1000)</option>
            <option value="custom">Custom...</option>
          </select>
        </div>

        {preset === 'custom' && (
          <div className="flex flex-col gap-1">
            <label
              className="text-xs font-semibold text-text"
              htmlFor="quiz-custom-scale"
            >
              Custom Point Values (comma-separated)
            </label>
            <input
              id="quiz-custom-scale"
              className={INPUT_CLASSES}
              type="text"
              value={customScale}
              onChange={(e) => setCustomScale(e.target.value)}
              placeholder="e.g. 100, 200, 400, 800"
            />
          </div>
        )}

        {preset !== 'freeform' && (
          <label className="flex items-start gap-2 text-sm text-text">
            <input
              type="checkbox"
              className="mt-1"
              checked={strictShape}
              onChange={(e) => setStrictShape(e.target.checked)}
            />
            <span>
              <span className="font-medium">Strict grid</span>
              <span className="block text-xs text-text-muted">
                {strictShape
                  ? 'Categories cannot have more questions than slots in the point scale.'
                  : 'Soft template: auto-fills default points from the scale, extra questions allowed.'}
              </span>
            </span>
          </label>
        )}
      </div>

      {validationError && <ErrorAlert>{validationError}</ErrorAlert>}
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
