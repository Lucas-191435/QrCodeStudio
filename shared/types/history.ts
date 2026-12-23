import type { QrConfig } from './qr'

/** Item do histórico: uma Configuração gerada com sucesso e o momento da Geração. */
export interface HistoryItem {
  id: string
  config: QrConfig
  /** ISO 8601. */
  createdAt: string
}

/**
 * Porta da persistência do histórico. A store depende só desta interface;
 * a implementação (localStorage hoje, HTTP/SQLite no futuro) é trocável.
 * É assíncrona mesmo com localStorage, para um adaptador remoto entrar sem mudar quem a usa.
 */
export interface HistoryRepository {
  /** Mais recentes primeiro. */
  list(): Promise<HistoryItem[]>
  /** Devolve a lista já cortada no limite. */
  add(item: HistoryItem): Promise<HistoryItem[]>
  remove(id: string): Promise<HistoryItem[]>
  /** Troca o item de mesmo id e o põe no topo. Se o id não existir mais, entra como novo. */
  replace(item: HistoryItem): Promise<HistoryItem[]>
  clear(): Promise<void>
}
