import type { ContentType } from '../../shared/types/content'

/** Símbolos desenhados em AppIconSprite.vue (`#icon-<nome>`). */
export type IconName =
  | 'qr' | 'download' | 'history' | 'trash' | 'retry' | 'alert'
  | 'check' | 'wifi-off' | 'clock' | 'cloud' | 'plus' | 'spark' | 'close' | 'edit' | 'share' | 'help'
  | 'text' | 'link' | 'wifi' | 'eye' | 'eye-off' | 'shield' | 'pix' | 'user' | 'app' | 'chat'

/** O ícone de cada Tipo de conteúdo. */
export const CONTENT_ICONS: Record<ContentType, IconName> = {
  'text': 'text',
  'url': 'link',
  'wifi': 'wifi',
  'contact': 'user',
  'whatsapp': 'chat',
  'pix': 'pix',
  'app-store': 'app'
}
