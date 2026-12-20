import { useTranslation } from 'react-i18next'
import { Button } from '../shared/components/Button'
import { buildBoardSlots } from '../shared/components/gameBoardSlots'
import { TileCell } from '../shared/components/TileCell'
import { buildTeamMap } from '../shared/teamColors'
import type { BoardCategoryView, TeamState } from '../shared/types'
import { countPlayedInCategory } from './playerBoardMobile.util'

export interface PlayerMobileCategoryQuestionsProps {
  category: BoardCategoryView
  slotCount: number
  pointScale: number[]
  teams?: TeamState[]
  activeQuestionId: number | null
  onBack: () => void
  onSelectOpenedTile: (questionId: number) => void
}

export function PlayerMobileCategoryQuestions({
  category,
  slotCount,
  pointScale,
  teams = [],
  activeQuestionId,
  onBack,
  onSelectOpenedTile,
}: PlayerMobileCategoryQuestionsProps) {
  const { t } = useTranslation()
  const slots = buildBoardSlots(category.tiles, slotCount, pointScale)
  const playedCount = countPlayedInCategory(category)
  const teamsById = buildTeamMap(teams)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={onBack}>
          {t('player.mobileBoard.backToCategories')}
        </Button>
        <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-mono text-xs font-bold text-text-muted">
          {t('player.mobileBoard.playedRatio', {
            played: playedCount,
            total: category.tiles.length,
          })}
        </span>
      </div>

      <div className="rounded-2xl border-2 border-border bg-surface p-3.5 shadow-[0_5px_0_var(--color-border-lip)]">
        <div className="mb-3 rounded-xl border-2 border-category-border bg-category px-3.5 py-2.5 text-category-text shadow-[0_3px_0_var(--color-category-lip)]">
          <h2 className="font-display text-lg font-extrabold tracking-tight">
            {category.name}
          </h2>
          {category.description && (
            <p className="mt-0.5 text-xs font-semibold opacity-80">
              {category.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {slots.map((slot, index) => (
            <TileCell
              key={
                slot.kind === 'tile'
                  ? slot.tile.questionId
                  : `empty-${category.id}-${index}`
              }
              slot={slot}
              teamsById={teamsById}
              onSelectOpenedTile={onSelectOpenedTile}
              activeQuestionId={activeQuestionId}
              disabled={false}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
