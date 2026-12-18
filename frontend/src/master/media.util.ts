import type { MediaRole } from '../shared/types'

export const ACCEPTED_MEDIA_EXTENSIONS =
  '.png,.jpg,.jpeg,.webp,.gif,.mp3,.ogg,.wav,.m4a,.mp4,.webm'

export interface PendingMediaItem {
  id: string
  file: File
  role: MediaRole
}
