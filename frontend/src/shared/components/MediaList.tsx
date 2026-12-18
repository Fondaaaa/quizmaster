import type { QuestionMediaItem } from '../types'
import { MediaPreview } from './MediaPreview'

interface MediaListProps {
  items: QuestionMediaItem[]
}

export function MediaList({ items }: MediaListProps) {
  if (items.length === 0) {
    return null
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => (
        <MediaPreview key={item.id} media={item} />
      ))}
    </div>
  )
}
