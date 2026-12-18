interface QuestionHeaderProps {
  text: string
  points: number
}

export function QuestionHeader({ text, points }: QuestionHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <h2 className="text-lg font-semibold text-text sm:text-xl">{text}</h2>
      <span className="shrink-0 rounded bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-text-muted">
        {points} {points === 1 ? 'pt' : 'pts'}
      </span>
    </div>
  )
}
