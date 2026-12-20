import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { getErrorDetails } from '../shared/error.util'
import type { QuizRequest, UnlockConditionKind } from '../shared/types'
import { UnlockRuleFields } from './UnlockRuleFields'
import {
  DEFAULT_QUIZ_FORM_VALUES,
  PRESET_SCALES,
  detectPreset,
  parseCustomScale,
  parseOptionalPositiveInt,
  parseUnlockRuleInput,
  type QuizFormInitialValues,
  type ShapePreset,
} from './quizForm.util'

interface QuizFormProps {
  initialValues?: QuizFormInitialValues
  submitLabel: string
  isSubmitting: boolean
  error: Error | null
  onSubmit: (request: QuizRequest) => void
  onCancel?: () => void
}

const INPUT_CLASSES =
  'rounded-base border border-border bg-surface px-2.5 py-2 text-text'

export function QuizForm({
  initialValues = DEFAULT_QUIZ_FORM_VALUES,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  onCancel,
}: QuizFormProps) {
  const { t } = useTranslation()
  const initialScale = initialValues.settings.pointScale
  const initialUnlockRule = initialValues.settings.unlockRule ?? null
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
  const [maxTriesInput, setMaxTriesInput] = useState(() =>
    initialValues.settings.maxTries != null
      ? String(initialValues.settings.maxTries)
      : '',
  )
  const [unlockEnabled, setUnlockEnabled] = useState(initialUnlockRule !== null)
  const [unlockFromPosition, setUnlockFromPosition] = useState(() =>
    initialUnlockRule ? String(initialUnlockRule.fromPosition) : '4',
  )
  const [unlockKind, setUnlockKind] = useState<UnlockConditionKind>(
    initialUnlockRule?.kind ?? 'TOTAL_SCORE',
  )
  const [unlockThreshold, setUnlockThreshold] = useState(() =>
    initialUnlockRule ? String(initialUnlockRule.threshold) : '500',
  )
  const [validationError, setValidationError] = useState<string | null>(null)

  function handlePresetChange(next: ShapePreset) {
    setPreset(next)
    setValidationError(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setValidationError(null)

    let pointScale: number[]
    if (preset === 'custom') {
      const parsed = parseCustomScale(customScale)
      if (!parsed) {
        setValidationError(t('master.quizForm.validation.customScale'))
        return
      }
      pointScale = parsed
    } else {
      pointScale = PRESET_SCALES[preset]
    }

    const maxTriesResult = parseOptionalPositiveInt(maxTriesInput)
    if (!maxTriesResult.valid) {
      setValidationError(t('master.quizForm.validation.maxTries'))
      return
    }

    const unlockRuleResult = parseUnlockRuleInput(
      unlockEnabled,
      unlockFromPosition,
      unlockKind,
      unlockThreshold,
      t,
    )
    if (!unlockRuleResult.valid) {
      setValidationError(unlockRuleResult.error)
      return
    }

    onSubmit({
      name: name.trim(),
      description: description.trim() === '' ? null : description.trim(),
      settings: {
        pointScale,
        maxTries: maxTriesResult.value,
        unlockRule: unlockRuleResult.value,
      },
    })
  }

  const errorDetails = getErrorDetails(error)

  return (
    <form className="flex flex-col gap-3.5" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-semibold text-text" htmlFor="quiz-name">
          {t('master.quizForm.nameLabel')}
        </label>
        <input
          id="quiz-name"
          className={INPUT_CLASSES}
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('master.quizForm.namePlaceholder')}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label
          className="text-sm font-semibold text-text"
          htmlFor="quiz-description"
        >
          {t('master.quizForm.descriptionLabel')}
        </label>
        <textarea
          id="quiz-description"
          className={`${INPUT_CLASSES} min-h-16 resize-y`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('master.quizForm.descriptionPlaceholder')}
        />
      </div>

      <div className="flex flex-col gap-2 rounded-base border border-border bg-surface-subtle/50 p-3.5">
        <div className="flex flex-col gap-1">
          <label
            className="text-sm font-semibold text-text"
            htmlFor="quiz-shape-preset"
          >
            {t('master.quizForm.shapeLabel')}
          </label>
          <select
            id="quiz-shape-preset"
            className={INPUT_CLASSES}
            value={preset}
            onChange={(e) => handlePresetChange(e.target.value as ShapePreset)}
          >
            <option value="freeform">
              {t('master.quizForm.presets.freeform')}
            </option>
            <option value="1-5">{t('master.quizForm.presets.scale1to5')}</option>
            <option value="100-500">
              {t('master.quizForm.presets.scale100to500')}
            </option>
            <option value="100-1000">
              {t('master.quizForm.presets.scale100to1000')}
            </option>
            <option value="custom">{t('master.quizForm.presets.custom')}</option>
          </select>
        </div>

        {preset === 'custom' && (
          <div className="flex flex-col gap-1">
            <label
              className="text-xs font-semibold text-text"
              htmlFor="quiz-custom-scale"
            >
              {t('master.quizForm.customScaleLabel')}
            </label>
            <input
              id="quiz-custom-scale"
              className={INPUT_CLASSES}
              type="text"
              value={customScale}
              onChange={(e) => setCustomScale(e.target.value)}
              placeholder={t('master.quizForm.customScalePlaceholder')}
            />
          </div>
        )}

        <p className="text-xs text-text-muted">
          {preset === 'freeform'
            ? t('master.quizForm.freeformHelp')
            : t('master.quizForm.fixedScaleHelp')}
        </p>
      </div>

      <div className="flex flex-col gap-1 rounded-base border border-border bg-surface-subtle/50 p-3.5">
        <label
          className="text-sm font-semibold text-text"
          htmlFor="quiz-max-tries"
        >
          {t('master.quizForm.maxTriesLabel')}
        </label>
        <input
          id="quiz-max-tries"
          className={INPUT_CLASSES}
          type="number"
          min={1}
          step={1}
          value={maxTriesInput}
          onChange={(e) => setMaxTriesInput(e.target.value)}
          placeholder={t('master.quizForm.maxTriesPlaceholder')}
        />
        <p className="text-xs text-text-muted">
          {t('master.quizForm.maxTriesHelp')}
        </p>
      </div>

      <UnlockRuleFields
        enabled={unlockEnabled}
        fromPosition={unlockFromPosition}
        kind={unlockKind}
        threshold={unlockThreshold}
        onEnabledChange={(next) => {
          setUnlockEnabled(next)
          setValidationError(null)
        }}
        onFromPositionChange={setUnlockFromPosition}
        onKindChange={setUnlockKind}
        onThresholdChange={setUnlockThreshold}
      />

      {validationError && <ErrorAlert>{validationError}</ErrorAlert>}
      {error && <ErrorAlert details={errorDetails}>{error.message}</ErrorAlert>}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button
            variant="secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? t('common.saving') : submitLabel}
        </Button>
      </div>
    </form>
  )
}
