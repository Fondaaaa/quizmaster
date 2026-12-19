interface QuestionOutcomeBarProps {
  disabled: boolean
  onCorrect: () => void
  onWrong: () => void
}

export function QuestionOutcomeBar({
  disabled,
  onCorrect,
  onWrong,
}: QuestionOutcomeBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-base border border-border bg-surface p-4">
      <button
        type="button"
        disabled={disabled}
        onClick={onCorrect}
        className="inline-flex flex-1 items-center justify-center rounded-xl border-2 border-success bg-success px-4 py-2.5 text-sm font-bold text-white transition-all cursor-pointer hover:not-disabled:opacity-90 active:not-disabled:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Correct Answer
      </button>
      <button
        type="button"
        disabled={disabled}
        title="Record a failed try and return to the board without revealing"
        onClick={onWrong}
        className="inline-flex flex-1 items-center justify-center rounded-xl border-2 border-danger bg-danger px-4 py-2.5 text-sm font-bold text-white transition-all cursor-pointer hover:not-disabled:bg-danger-hover active:not-disabled:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Wrong Answer
      </button>
    </div>
  )
}
