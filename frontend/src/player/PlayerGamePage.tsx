import { Link, useParams } from '@tanstack/react-router'

export function PlayerGamePage() {
  const { gameId } = useParams({ from: '/play/$gameId' })

  return (
    <section className="flex flex-col gap-4">
      <Link
        to="/play"
        className="inline-block text-sm no-underline hover:underline"
      >
        ← Back to Active Games
      </Link>
      <div className="rounded-base border border-border bg-surface p-6 text-center text-sm text-text-muted">
        Game #{gameId} live view will be added in Step 5b.
      </div>
    </section>
  )
}
