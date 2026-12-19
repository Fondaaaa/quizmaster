interface QuestionOutcomeBarProps {
  disabled: boolean
  activeTeamName?: string | null
  questionPoints?: number | null
  hasMultipleTeams?: boolean
  onCorrect: () => void
  onWrong: () => void
}

export function QuestionOutcomeBar({
  disabled,
  activeTeamName,
  questionPoints,
  hasMultipleTeams,
  onCorrect,
  onWrong,
}: QuestionOutcomeBarProps) {
  const correctLabel =
    activeTeamName && questionPoints != null
      ? `Correct Answer (+${questionPoints} → ${activeTeamName})`
      : 'Correct Answer'
  const wrongLabel = hasMultipleTeams
    ? 'Wrong Answer (Next Turn)'
    : 'Wrong Answer'

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-base border border-border bg-surface p-4">
      <button
        type="button"
        disabled={disabled}
        onClick={onCorrect}
        className="inline-flex flex-1 items-center justify-center rounded-xl border-2 border-success bg-success px-4 py-2.5 text-sm font-bold text-white transition-all cursor-pointer hover:not-disabled:opacity-90 active:not-disabled:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {correctLabel}
      </button>
      <button
        type="button"
        disabled={disabled}
        title="Record a failed try and return to the board without showing the answer"
        onClick={onWrong}
        className="inline-flex flex-1 items-center justify-center rounded-xl border-2 border-danger bg-danger px-4 py-2.5 text-sm font-bold text-white transition-all cursor-pointer hover:not-disabled:bg-danger-hover active:not-disabled:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {wrongLabel}
      </button>
    </div>
  )
}
