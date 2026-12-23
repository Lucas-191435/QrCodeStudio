import type { HistoryItem } from '../../shared/types/history'
import type { QrConfig } from '../../shared/types/qr'
import { findSameConfig, sameQrConfig } from '../../shared/utils/history'

/** De onde veio o que o Destaque mostra: de um "Gerar", ou de reexibir um item salvo. */
export type DisplayKind = 'generate' | 'show'

export const EDIT_CONFLICT_MESSAGE = 'Já existe um QR Code com essa configuração no histórico. Mude algum campo ou cancele a edição.'
export const ALREADY_SAVED_MESSAGE = 'Este QR Code já está salvo no histórico.'

export interface DraftState {
  /** Item em Edição, ou null na criação. */
  editing: HistoryItem | null
  /** Configuração do formulário, ou null se algum campo está inválido. */
  form: QrConfig | null
  /** Configuração que o Destaque mostra com sucesso, ou null (carregando, erro, vazio). */
  shown: QrConfig | null
  /** De onde veio o que o Destaque mostra, ou null. */
  shownKind: DisplayKind | null
  items: readonly HistoryItem[]
}

/**
 * O Rascunho atual: o que o Destaque mostra, vindo de um "Gerar", e que ainda não está salvo.
 * Na criação, "salvo" é estar no histórico. Na Edição, é ser igual ao item em Edição.
 * É derivado: erro, "Tentar de novo" e salvar já mudam o resultado, sem estado à parte.
 */
export function currentDraft({ editing, shown, shownKind, items }: Omit<DraftState, 'form'>): QrConfig | null {
  if (!shown || shownKind !== 'generate') return null
  if (editing) return sameQrConfig(shown, editing.config) ? null : shown
  return findSameConfig(items, shown) ? null : shown
}

/**
 * Por que o "Salvar" está bloqueado, ou null se pode salvar.
 * Salvar grava o que está no Destaque, então ele precisa mostrar exatamente o formulário.
 * Na Edição, salvar sem mudar nada vale (o item só sobe para o topo); na criação, o que
 * já está no histórico não é salvo de novo.
 */
export function saveBlock({ editing, form, shown, items }: Omit<DraftState, 'shownKind'>): string | null {
  if (!form) return 'Corrija os campos e gere de novo para salvar.'
  if (!shown || !sameQrConfig(form, shown)) return 'Gere o QR Code com as mudanças para poder salvar.'
  if (editing) return findSameConfig(items, form, editing.id) ? EDIT_CONFLICT_MESSAGE : null
  return findSameConfig(items, form) ? ALREADY_SAVED_MESSAGE : null
}

/** O "Salvar" aparece na Edição e, na criação, depois da primeira Geração com sucesso. */
export function showSave({ editing, everGenerated }: { editing: HistoryItem | null, everGenerated: boolean }): boolean {
  return editing !== null || everGenerated
}
