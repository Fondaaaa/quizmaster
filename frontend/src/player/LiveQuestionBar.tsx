import { useTranslation } from 'react-i18next'

interface LiveQuestionBarProps {
  categoryName: string | null
  points: number
  onJumpToLive: () => void
}

export function LiveQuestionBar({
  categoryName,
  points,
  onJumpToLive,
}: LiveQuestionBarProps) {
  const { t } = useTranslation()

  return (
    <button
      type="button"
      onClick={onJumpToLive}
      className="sticky top-2 z-20 flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-accent-lip bg-accent px-4 py-2.5 text-left text-white shadow-[0_4px_0_var(--color-accent-lip)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-accent-lip)]"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-white animate-pulse" />
        <span className="truncate text-sm font-extrabold">
          {t('player.liveBar.livePrefix')}{' '}
          {categoryName ? `${categoryName} · ` : ''}
          <span className="font-mono">
            {t('common.points', { count: points })}
          </span>
        </span>
      </div>
      <span className="shrink-0 rounded-lg bg-white/20 px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wide">
        {t('player.liveBar.view')}
      </span>
    </button>
  )
}
