import { beforeEach, describe, expect, test } from 'bun:test'
import { createPinia, setActivePinia } from 'pinia'
import { usePreferencesStore } from '../../app/stores/preferences'
import type { PreferencesRepository, QrPreferences } from '../../shared/types/preferences'
import { ORIGINAL_PREFERENCES } from '../../shared/utils/preferences'

const blue: QrPreferences = { size: 500, color: '#012d3d', bgColor: '#ffffff', format: 'svg' }

/** Repositório em memória; `failing` faz toda gravação falhar. */
function fakeRepository(initial: QrPreferences | null = null) {
  const state = { stored: initial, failing: false, reads: 0 }
  const write = (next: QrPreferences | null) => {
    if (state.failing) throw new Error('falhou')
    state.stored = next
  }
  const repository: PreferencesRepository = {
    get: async () => {
      state.reads++
      return state.stored
    },
    save: async preferences => write(preferences),
    clear: async () => write(null)
  }
  return { repository, state }
}

beforeEach(() => setActivePinia(createPinia()))

describe('usePreferencesStore', () => {
  test('começa no Padrão original; load lê o repositório uma vez só', async () => {
    const store = usePreferencesStore()
    const { repository, state } = fakeRepository(blue)
    store.connect(repository)
    expect(store.saved).toBeNull()
    expect(store.current).toEqual(ORIGINAL_PREFERENCES)
    await store.load()
    await store.load()
    expect(store.saved).toEqual(blue)
    expect(store.current).toEqual(blue)
    expect(state.reads).toBe(1)
  })

  test('save grava e reset apaga', async () => {
    const store = usePreferencesStore()
    const { repository, state } = fakeRepository()
    store.connect(repository)
    await store.save(blue)
    expect(state.stored).toEqual(blue)
    await store.reset()
    expect(state.stored).toBeNull()
    expect(store.current).toEqual(ORIGINAL_PREFERENCES)
  })

  test('salvar valores iguais ao Padrão original apaga as Preferências', async () => {
    const store = usePreferencesStore()
    const { repository, state } = fakeRepository(blue)
    store.connect(repository)
    await store.load()
    await store.save({ ...ORIGINAL_PREFERENCES })
    expect(store.saved).toBeNull()
    expect(state.stored).toBeNull()
  })

  test('uma gravação durante a leitura vence o resultado dela', async () => {
    const store = usePreferencesStore()
    const { repository } = fakeRepository(blue)
    store.connect(repository)
    const loading = store.load()
    await store.save({ ...blue, size: 150 })
    await loading
    expect(store.saved?.size).toBe(150)
  })

  test('falha ao salvar: vale em memória, avisa e não se perde num novo load', async () => {
    const store = usePreferencesStore()
    const { repository, state } = fakeRepository()
    store.connect(repository)
    state.failing = true
    await store.save(blue)
    expect(store.saveError).toContain('Não foi possível salvar')
    await store.load()
    expect(store.saved).toEqual(blue)

    state.failing = false
    await store.save({ ...blue, size: 150 })
    expect(store.saveError).toBeNull()
  })

  test('falha ao apagar: volta ao Padrão original em memória e avisa', async () => {
    const store = usePreferencesStore()
    const { repository, state } = fakeRepository(blue)
    store.connect(repository)
    await store.load()
    state.failing = true
    await store.reset()
    expect(store.saved).toBeNull()
    expect(store.saveError).toContain('só nesta aba')
  })
})
