import { Link, useParams } from '@tanstack/react-router'
import { ErrorAlert } from '../shared/components/ErrorAlert'
import { parsePositiveIntId } from '../shared/route.util'
import { PlayerGameLoader } from './PlayerGameLoader'

const BACK_LINK_CLASSES =
  'inline-flex shrink-0 items-center rounded-lg border-2 border-border bg-surface px-2.5 py-1 text-xs font-bold text-text-muted no-underline transition-colors hover:border-accent hover:text-accent'

export function PlayerGamePage() {
  const { gameId } = useParams({ from: '/play/$gameId' })
  const numericId = parsePositiveIntId(gameId)

  const backLink = (
    <Link to="/play" className={BACK_LINK_CLASSES}>
      ← Games
    </Link>
  )

  if (numericId === null) {
    return (
      <section className="flex flex-col gap-3">
        <div>{backLink}</div>
        <ErrorAlert>Invalid game ID: {gameId}</ErrorAlert>
      </section>
    )
  }

  return <PlayerGameLoader gameId={numericId} backLink={backLink} />
}
