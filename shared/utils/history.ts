import type { Content } from '../types/content'
import type { HistoryItem } from '../types/history'
import type { QrConfig } from '../types/qr'
import { readContent } from './content'
import { validateQrConfig } from './qr-options'

/** Quantos Itens do histórico ficam guardados. Os mais antigos saem primeiro. */
export const HISTORY_LIMIT = 10

/** Mesma Configuração = mesmo QR Code. As cores já chegam normalizadas (#rrggbb minúsculo). */
export function sameQrConfig(a: Readonly<QrConfig>, b: Readonly<QrConfig>): boolean {
  return a.data === b.data
    && a.size === b.size
    && a.color === b.color
    && a.bgColor === b.bgColor
    && a.format === b.format
}

/**
 * Põe o item no topo. Se a mesma Configuração já estava no histórico, o item antigo sai:
 * gerar de novo move para o topo, sem duplicar. Corta no limite.
 */
export function addToHistory(
  items: readonly HistoryItem[],
  item: HistoryItem,
  limit: number = HISTORY_LIMIT
): HistoryItem[] {
  return [item, ...items.filter(existing => !sameQrConfig(existing.config, item.config))].slice(0, limit)
}

/** O item mais antigo, que sai se esta Configuração for salva com o histórico cheio, ou null se nenhum sai. */
export function evictedByAdding(
  items: readonly HistoryItem[],
  config: Readonly<QrConfig>,
  limit: number = HISTORY_LIMIT
): HistoryItem | null {
  return items.length >= limit && !findSameConfig(items, config) ? items.at(-1) ?? null : null
}

/**
 * Substitui o item de mesmo id (Edição) e o põe no topo; se o id não existir, entra como novo.
 * Outro item com a mesma Configuração também sai, para nunca haver repetidos
 * (a interface já bloqueia esse caso antes de gerar).
 */
export function replaceInHistory(
  items: readonly HistoryItem[],
  item: HistoryItem,
  limit: number = HISTORY_LIMIT
): HistoryItem[] {
  const others = items.filter(existing => existing.id !== item.id && !sameQrConfig(existing.config, item.config))
  return [item, ...others].slice(0, limit)
}

/** O item com a mesma Configuração, ignorando `exceptId` (o próprio item em Edição). */
export function findSameConfig(
  items: readonly HistoryItem[],
  config: Readonly<QrConfig>,
  exceptId?: string
): HistoryItem | undefined {
  return items.find(item => item.id !== exceptId && sameQrConfig(item.config, config))
}

/** Id do item. `randomUUID` só existe em contexto seguro (https ou localhost); fora dele, um id aleatório basta. */
export function createHistoryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createHistoryItem(
  config: QrConfig,
  content: Content,
  now: Date = new Date(),
  id: string = createHistoryId()
): HistoryItem {
  return { id, config, content, createdAt: now.toISOString() }
}

/**
 * Valida um item lido de fora (localStorage, API). Devolve null se não for um Item do histórico válido.
 * O `content` nunca invalida o item: sem ele (itens antigos) ou com ele estragado, o item vira Texto.
 */
export function parseHistoryItem(value: unknown): HistoryItem | null {
  if (typeof value !== 'object' || value === null) return null
  const { id, config, content, createdAt } = value as Record<string, unknown>
  if (typeof id !== 'string' || id === '') return null
  if (typeof createdAt !== 'string' || Number.isNaN(Date.parse(createdAt))) return null
  if (typeof config !== 'object' || config === null) return null

  const validation = validateQrConfig(config as Record<string, unknown>)
  if (!validation.ok) return null
  return { id, config: validation.config, content: readContent(content, validation.config.data), createdAt }
}

/**
 * Versão do formato salvo; versão desconhecida é ignorada, e o histórico se perde. Por isso um campo
 * novo que pode faltar (como o `content`) não sobe a versão.
 */
export const HISTORY_STORAGE_VERSION = 1

export interface StoredHistory {
  version: typeof HISTORY_STORAGE_VERSION
  items: HistoryItem[]
}

/**
 * Lê o histórico salvo sem nunca lançar erro: JSON inválido, versão desconhecida ou
 * formato errado viram lista vazia; itens inválidos ou repetidos são descartados.
 */
export function parseStoredHistory(raw: string | null, limit: number = HISTORY_LIMIT): HistoryItem[] {
  if (!raw) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  }
  catch {
    return []
  }
  if (typeof parsed !== 'object' || parsed === null) return []
  const { version, items } = parsed as Record<string, unknown>
  if (version !== HISTORY_STORAGE_VERSION || !Array.isArray(items)) return []

  const result: HistoryItem[] = []
  for (const value of items) {
    const item = parseHistoryItem(value)
    if (item && !result.some(existing => sameQrConfig(existing.config, item.config))) result.push(item)
    if (result.length === limit) break
  }
  return result
}

export function serializeHistory(items: readonly HistoryItem[]): string {
  const stored: StoredHistory = { version: HISTORY_STORAGE_VERSION, items: [...items] }
  return JSON.stringify(stored)
}
