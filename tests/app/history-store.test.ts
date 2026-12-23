import { beforeEach, describe, expect, test } from 'bun:test'
import { createPinia, setActivePinia } from 'pinia'
import { useHistoryStore } from '../../app/stores/history'
import type { Content } from '../../shared/types/content'
import type { HistoryItem, HistoryRepository } from '../../shared/types/history'
import type { QrConfig } from '../../shared/types/qr'
import { addToHistory, replaceInHistory } from '../../shared/utils/history'

const config = (data: string): QrConfig => ({ data, size: 300, color: '#000000', bgColor: '#ffffff', format: 'png' })

const asText = (data: string): Content => ({ type: 'text', fields: { text: data } })

/** Repositório em memória; `failing` faz toda gravação falhar. */
function fakeRepository(initial: HistoryItem[] = []) {
  let items = initial
  const state = { failing: false }
  const guard = () => {
    if (state.failing) throw new Error('falhou')
  }
  const repository: HistoryRepository = {
    list: async () => items,
    add: async (item) => {
      guard()
      return (items = addToHistory(items, item))
    },
    replace: async (item) => {
      guard()
      return (items = replaceInHistory(items, item))
    },
    remove: async (id) => {
      guard()
      return (items = items.filter(i => i.id !== id))
    },
    clear: async () => {
      guard()
      items = []
    }
  }
  return { repository, state }
}

beforeEach(() => setActivePinia(createPinia()))

describe('useHistoryStore', () => {
  test('começa vazia e não pronta; load lê o repositório', async () => {
    const saved: HistoryItem = { id: '1', config: config('a'), content: asText('a'), createdAt: '2026-12-22T10:00:00.000Z' }
    const store = useHistoryStore()
    expect(store.ready).toBe(false)
    store.connect(fakeRepository([saved]).repository)
    await store.load()
    expect(store.ready).toBe(true)
    expect(store.items).toEqual([saved])
  })

  test('add grava pelo repositório; a mesma Configuração sobe sem duplicar', async () => {
    const store = useHistoryStore()
    store.connect(fakeRepository().repository)
    await store.add(config('a'), asText('a'))
    await store.add(config('b'), asText('b'))
    await store.add(config('a'), asText('a'))
    expect(store.items.map(i => i.config.data)).toEqual(['a', 'b'])
    expect(store.saveError).toBeNull()
  })

  test('falha ao gravar: mantém em memória e avisa', async () => {
    const store = useHistoryStore()
    const { repository, state } = fakeRepository()
    store.connect(repository)
    state.failing = true
    await store.add(config('a'), asText('a'))
    expect(store.items.map(i => i.config.data)).toEqual(['a'])
    expect(store.saveError).toContain('Não foi possível salvar')

    state.failing = false
    await store.add(config('b'), asText('b'))
    expect(store.saveError).toBeNull()
  })

  test('replace troca a Configuração, mantém o id e põe no topo', async () => {
    const store = useHistoryStore()
    store.connect(fakeRepository().repository)
    await store.add(config('a'), asText('a'))
    await store.add(config('b'), asText('b'))
    const id = store.items[1]!.id
    await store.replace(id, config('a editado'), asText('a editado'))
    expect(store.items.map(i => [i.id, i.config.data])).toEqual([[id, 'a editado'], [store.items[1]!.id, 'b']])
    expect(store.items).toHaveLength(2)
  })

  test('replace que falha ao gravar aplica em memória e avisa', async () => {
    const store = useHistoryStore()
    const { repository, state } = fakeRepository()
    store.connect(repository)
    await store.add(config('a'), asText('a'))
    const id = store.items[0]!.id
    state.failing = true
    await store.replace(id, config('a2'), asText('a2'))
    expect(store.items.map(i => [i.id, i.config.data])).toEqual([[id, 'a2']])
    expect(store.saveError).toContain('Não foi possível salvar')
  })

  test('add e replace guardam o tipo e os campos', async () => {
    const store = useHistoryStore()
    store.connect(fakeRepository().repository)
    await store.add(config('https://a.com'), asText('https://a.com'))
    expect(store.items[0]!.content).toEqual(asText('https://a.com'))

    // Só o tipo mudou: a mesma Configuração, o mesmo item.
    const content: Content = { type: 'url', fields: { url: 'a.com' } }
    await store.replace(store.items[0]!.id, config('https://a.com'), content)
    expect(store.items.map(i => i.content)).toEqual([content])
  })

  test('remove e clear', async () => {
    const store = useHistoryStore()
    store.connect(fakeRepository().repository)
    await store.add(config('a'), asText('a'))
    await store.add(config('b'), asText('b'))
    await store.remove(store.items[0]!.id)
    expect(store.items.map(i => i.config.data)).toEqual(['a'])
    await store.clear()
    expect(store.items).toEqual([])
  })
})
