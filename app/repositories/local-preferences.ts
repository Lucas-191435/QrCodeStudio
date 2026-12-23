import type { PreferencesRepository } from '../../shared/types/preferences'
import { parseStoredPreferences, serializePreferences } from '../../shared/utils/preferences'

export const PREFERENCES_STORAGE_KEY = 'qr-code-studio:preferences'

/** O pedaço do Web Storage que o adaptador usa. Nos testes, um objeto em memória faz o papel. */
export type PreferencesStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** O navegador não deixou gravar (modo privado, armazenamento bloqueado ou cheio). */
export class PreferencesStorageError extends Error {
  constructor(options?: ErrorOptions) {
    super('Não foi possível salvar as preferências neste navegador.', options)
    this.name = 'PreferencesStorageError'
  }
}

/**
 * Adaptador localStorage do PreferencesRepository.
 * `getStorage` é uma função porque só acessar `window.localStorage` já pode lançar erro
 * quando o navegador bloqueia o armazenamento; assim a falha cai no tratamento abaixo.
 */
export function createLocalPreferencesRepository(getStorage: () => PreferencesStorage): PreferencesRepository {
  function write(change: (storage: PreferencesStorage) => void): void {
    try {
      change(getStorage())
    }
    catch (error) {
      throw new PreferencesStorageError({ cause: error })
    }
  }

  return {
    async get() {
      try {
        return parseStoredPreferences(getStorage().getItem(PREFERENCES_STORAGE_KEY))
      }
      catch {
        return null
      }
    },
    async save(preferences) {
      write(storage => storage.setItem(PREFERENCES_STORAGE_KEY, serializePreferences(preferences)))
    },
    async clear() {
      write(storage => storage.removeItem(PREFERENCES_STORAGE_KEY))
    }
  }
}
