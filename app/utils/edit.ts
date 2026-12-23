import type { HistoryItem } from '../../shared/types/history'
import type { QrConfig } from '../../shared/types/qr'
import { findSameConfig, sameQrConfig } from '../../shared/utils/history'

export const EDIT_CONFLICT_MESSAGE = 'Já existe um QR Code com essa configuração no histórico. Mude algum campo ou cancele a edição.'

export interface EditSaveInput {
  /** Item em Edição. */
  editing: HistoryItem
  /** Configuração do formulário, ou null se algum campo está inválido. */
  form: QrConfig | null
  /** Configuração que o Destaque mostra com sucesso, ou null (carregando, erro, vazio). */
  shown: QrConfig | null
  items: readonly HistoryItem[]
}

/**
 * Por que "Salvar alterações" está bloqueado, ou null se pode salvar.
 * Salvar grava o que está no Destaque, então ele precisa mostrar exatamente o formulário.
 * Salvar sem mudar nada vale: o item só sobe para o topo.
 */
export function editSaveBlock({ editing, form, shown, items }: EditSaveInput): string | null {
  if (!form) return 'Corrija os campos e gere de novo para salvar.'
  if (!shown || !sameQrConfig(form, shown)) return 'Gere o QR Code com as mudanças para poder salvar.'
  if (findSameConfig(items, form, editing.id)) return EDIT_CONFLICT_MESSAGE
  return null
}

/**
 * Há uma prévia gerada e não salva: o Destaque mostra uma Configuração diferente da
 * que o item tem. Sair da Edição nesse caso pede confirmação.
 */
export function hasUnsavedPreview(editing: HistoryItem | null, shown: QrConfig | null): boolean {
  return editing !== null && shown !== null && !sameQrConfig(shown, editing.config)
}
