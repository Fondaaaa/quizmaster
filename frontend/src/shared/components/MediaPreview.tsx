import { useTranslation } from 'react-i18next'
import type { MediaResponse } from '../types'

interface MediaPreviewProps {
  media: Pick<MediaResponse, 'kind' | 'role' | 'url'>
}

export function MediaPreview({ media }: MediaPreviewProps) {
  const { t } = useTranslation()

  switch (media.kind) {
    case 'IMAGE':
      return (
        <img
          src={media.url}
          alt={t(`media.roleAlt.${media.role}`)}
          className="block max-h-[220px] max-w-full rounded-md bg-surface-subtle object-contain"
          loading="lazy"
        />
      )
    case 'AUDIO':
      return (
        <audio controls src={media.url} className="w-full max-w-[360px]" />
      )
    case 'VIDEO':
      return (
        <video
          controls
          src={media.url}
          className="block max-h-[240px] max-w-full rounded-md bg-black"
        />
      )
  }
}
