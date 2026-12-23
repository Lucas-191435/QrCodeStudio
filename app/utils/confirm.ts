import type { IconName } from './icon'

/** O que o AppConfirmDialog mostra. */
export interface ConfirmOptions {
  title: string
  message: string
  /** Texto do botão que confirma (ação destrutiva). */
  confirmLabel: string
  /** Ícone do botão que confirma. Padrão: lixeira. */
  confirmIcon?: IconName
}

/** O que o AppConfirmDialog expõe para quem o usa por template ref. */
export interface ConfirmDialogApi {
  /** Abre o diálogo; resolve true se o usuário confirmou. */
  open(options: ConfirmOptions): Promise<boolean>
}

/** Encurta um texto para caber numa frase (ex.: o conteúdo de um QR Code num diálogo). */
export function truncateText(text: string, max = 60): string {
  const chars = [...text]
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : text
}
