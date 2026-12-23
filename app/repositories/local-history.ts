import type { HistoryItem, HistoryRepository } from '../../shared/types/history'
import { addToHistory, HISTORY_LIMIT, parseStoredHistory, replaceInHistory, serializeHistory } from '../../shared/utils/history'

export const HISTORY_STORAGE_KEY = 'qr-code-studio:history'

/** O pedaço do Web Storage que o adaptador usa. Nos testes, um objeto em memória faz o papel. */
export type HistoryStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** O navegador não deixou gravar (modo privado, armazenamento bloqueado ou cheio). */
export class HistoryStorageError extends Error {
  constructor(options?: ErrorOptions) {
    super('Não foi possível salvar o histórico neste navegador.', options)
    this.name = 'HistoryStorageError'
  }
}

function isQuotaError(error: unknown): boolean {
  return error instanceof DOMException
    && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
}

export interface LocalHistoryOptions {
  key?: string
  limit?: number
}

/**
 * Adaptador localStorage do HistoryRepository (ADR-0001).
 * `getStorage` é uma função porque só acessar `window.localStorage` já pode lançar erro
 * quando o navegador bloqueia o armazenamento; assim a falha cai no tratamento abaixo.
 */
export function createLocalHistoryRepository(
  getStorage: () => HistoryStorage,
  { key = HISTORY_STORAGE_KEY, limit = HISTORY_LIMIT }: LocalHistoryOptions = {}
): HistoryRepository {
  function read(): HistoryItem[] {
    try {
      return parseStoredHistory(getStorage().getItem(key), limit)
    }
    catch {
      return []
    }
  }

  /** Grava a lista. Sem espaço, tira os mais antigos e tenta de novo. Devolve o que de fato ficou salvo. */
  function write(items: HistoryItem[]): HistoryItem[] {
    let toSave = items
    for (;;) {
      try {
        getStorage().setItem(key, serializeHistory(toSave))
        return toSave
      }
      catch (error) {
        if (!isQuotaError(error) || toSave.length <= 1) throw new HistoryStorageError({ cause: error })
        toSave = toSave.slice(0, -1)
      }
    }
  }

  return {
    async list() {
      return read()
    },
    async add(item) {
      return write(addToHistory(read(), item, limit))
    },
    async replace(item) {
      return write(replaceInHistory(read(), item, limit))
    },
    async remove(id) {
      return write(read().filter(item => item.id !== id))
    },
    async clear() {
      try {
        getStorage().removeItem(key)
      }
      catch (error) {
        throw new HistoryStorageError({ cause: error })
      }
    }
  }
}
