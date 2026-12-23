import { describe, expect, test } from 'bun:test'
import {
  createLocalPreferencesRepository,
  PREFERENCES_STORAGE_KEY,
  type PreferencesStorage,
  PreferencesStorageError
} from '../../app/repositories/local-preferences'
import type { QrPreferences } from '../../shared/types/preferences'

const blue: QrPreferences = { size: 500, color: '#012d3d', bgColor: '#ffffff', format: 'svg' }

/** Web Storage em memória. Com `state.full`, toda gravação lança QuotaExceededError. */
function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  const state = { full: false }
  const storage: PreferencesStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => {
      if (state.full) throw new DOMException('cheio', 'QuotaExceededError')
      data.set(key, value)
    },
    removeItem: key => void data.delete(key)
  }
  return { storage, data, state }
}

describe('createLocalPreferencesRepository', () => {
  test('vazio: null', async () => {
    expect(await createLocalPreferencesRepository(() => memoryStorage().storage).get()).toBeNull()
  })

  test('grava no formato versionado e sobrevive a uma nova instância (como um F5)', async () => {
    const { storage, data } = memoryStorage()
    await createLocalPreferencesRepository(() => storage).save(blue)
    expect(JSON.parse(data.get(PREFERENCES_STORAGE_KEY)!)).toEqual({ version: 1, preferences: blue })
    expect(await createLocalPreferencesRepository(() => storage).get()).toEqual(blue)
  })

  test('clear apaga só a chave das Preferências', async () => {
    const { storage, data } = memoryStorage({ outra: 'fica' })
    const repo = createLocalPreferencesRepository(() => storage)
    await repo.save(blue)
    await repo.clear()
    expect([...data.keys()]).toEqual(['outra'])
  })

  test('corrompido: null, e a próxima gravação conserta', async () => {
    const { storage } = memoryStorage({ [PREFERENCES_STORAGE_KEY]: '{quebrado' })
    const repo = createLocalPreferencesRepository(() => storage)
    expect(await repo.get()).toBeNull()
    await repo.save(blue)
    expect(await repo.get()).toEqual(blue)
  })

  test('bloqueado: lê null, e gravar ou apagar lança PreferencesStorageError', async () => {
    const repo = createLocalPreferencesRepository(() => {
      throw new DOMException('bloqueado', 'SecurityError')
    })
    expect(await repo.get()).toBeNull()
    await expect(repo.save(blue)).rejects.toBeInstanceOf(PreferencesStorageError)
    await expect(repo.clear()).rejects.toBeInstanceOf(PreferencesStorageError)
  })

  test('cheio: lança o erro e mantém o que estava salvo', async () => {
    const { storage, state } = memoryStorage()
    const repo = createLocalPreferencesRepository(() => storage)
    await repo.save(blue)
    state.full = true
    await expect(repo.save({ ...blue, size: 150 })).rejects.toBeInstanceOf(PreferencesStorageError)
    expect(await repo.get()).toEqual(blue)
  })
})
