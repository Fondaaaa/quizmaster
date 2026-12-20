import { Link, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { parsePositiveIntId } from '../shared/route.util'
import { PlayerGameLoader } from './PlayerGameLoader'

const BACK_LINK_CLASSES =
  'inline-flex shrink-0 items-center rounded-lg border-2 border-border bg-surface px-2.5 py-1 text-xs font-bold text-text-muted no-underline transition-colors hover:border-accent hover:text-accent'

export function PlayerGamePage() {
  const { t } = useTranslation()
  const { gameId } = useParams({ from: '/play/$gameId' })
  const numericId = parsePositiveIntId(gameId)

  const backLink = (
    <Link to="/play" className={BACK_LINK_CLASSES}>
      {t('player.games.backToGames')}
    </Link>
  )

  if (numericId === null) {
    return (
      <section className="flex flex-col gap-3">
        <div>{backLink}</div>
        <ErrorAlert>{t('player.games.invalidGameId', { gameId })}</ErrorAlert>
      </section>
    )
  }

  return <PlayerGameLoader gameId={numericId} backLink={backLink} />
}
