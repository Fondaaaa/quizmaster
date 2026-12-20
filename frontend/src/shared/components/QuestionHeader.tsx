import { useTranslation } from 'react-i18next'

interface QuestionHeaderProps {
  text: string
  points: number
}

export function QuestionHeader({ text, points }: QuestionHeaderProps) {
  const { t } = useTranslation()

  return (
    <div className="flex items-start justify-between gap-3">
      <h2 className="font-display text-xl font-extrabold tracking-tight text-text sm:text-2xl">
        {text}
      </h2>
      <span className="shrink-0 rounded-lg bg-accent px-2.5 py-1 font-mono text-xs font-bold text-white shadow-[0_2px_0_var(--color-accent-lip)]">
        {t('common.points', { count: points })}
      </span>
    </div>
  )
}
