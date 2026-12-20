import { useTranslation } from 'react-i18next'
import type { BoardCategoryView } from '../shared/types'
import {
  categoryHasActiveQuestion,
  countPlayedInCategory,
} from './playerBoardMobile.util'

export interface PlayerMobileCategoryListProps {
  categories: BoardCategoryView[]
  activeQuestionId: number | null
  onSelectCategory: (categoryId: number) => void
}

export function PlayerMobileCategoryList({
  categories,
  activeQuestionId,
  onSelectCategory,
}: PlayerMobileCategoryListProps) {
  const { t } = useTranslation()

  if (categories.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-border bg-surface p-6 text-center text-sm text-text-muted">
        {t('board.noCategories')}
      </div>
    )
  }

  return (
    <ul className="flex list-none flex-col gap-2.5 p-0">
      {categories.map((category) => {
        const playedCount = countPlayedInCategory(category)
        const totalCount = category.tiles.length
        const isLive = categoryHasActiveQuestion(category, activeQuestionId)
        const allPlayed = totalCount > 0 && playedCount === totalCount

        const cardClasses = allPlayed
          ? 'flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-category-border bg-category px-4 py-3.5 text-left text-category-text opacity-60 shadow-[0_3px_0_var(--color-category-lip)] transition-all active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-category-lip)]'
          : 'flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-category-border bg-category px-4 py-3.5 text-left text-category-text shadow-[0_4px_0_var(--color-category-lip)] transition-all active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-category-lip)]'

        return (
          <li key={category.id}>
            <button
              type="button"
              onClick={() => onSelectCategory(category.id)}
              className={cardClasses}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-display text-base font-extrabold tracking-tight">
                    {category.name}
                  </span>
                  {isLive && (
                    <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                      {t('board.live')}
                    </span>
                  )}
                </div>
                {category.description && (
                  <div className="mt-0.5 truncate text-xs font-semibold opacity-80">
                    {category.description}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-full bg-black/10 px-2.5 py-0.5 font-mono text-xs font-bold text-category-text">
                  {playedCount}/{totalCount}
                </span>
                <span aria-hidden="true" className="text-base font-extrabold">
                  →
                </span>
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
