import type { MediaResponse } from '../types'
import styles from './MediaPreview.module.css'

interface MediaPreviewProps {
  media: MediaResponse
}

export function MediaPreview({ media }: MediaPreviewProps) {
  switch (media.kind) {
    case 'IMAGE':
      return (
        <img
          src={media.url}
          alt={`${media.role.toLowerCase()} media`}
          className={styles.image}
          loading="lazy"
        />
      )
    case 'AUDIO':
      return <audio controls src={media.url} className={styles.audio} />
    case 'VIDEO':
      return <video controls src={media.url} className={styles.video} />
  }
}
