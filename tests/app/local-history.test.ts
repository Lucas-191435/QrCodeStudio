import { describe, expect, test } from 'bun:test'
import {
  createLocalHistoryRepository,
  HISTORY_STORAGE_KEY,
  type HistoryStorage,
  HistoryStorageError
} from '../../app/repositories/local-history'
import type { HistoryItem } from '../../shared/types/history'
import { serializeHistory } from '../../shared/utils/history'

const item = (data: string): HistoryItem => ({
  id: `id-${data}`,
  config: { data, size: 300, color: '#000000', bgColor: '#ffffff', format: 'png' },
  content: { type: 'text', fields: { text: data } },
  createdAt: '2026-12-22T10:00:00.000Z'
})

/** Web Storage em memória. `maxItems` simula a cota: gravar mais itens que isso lança QuotaExceededError. */
function memoryStorage(initial: Record<string, string> = {}, maxItems = Infinity) {
  const data = new Map(Object.entries(initial))
  const storage: HistoryStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => {
      if ((JSON.parse(value).items as unknown[]).length > maxItems) throw new DOMException('cheio', 'QuotaExceededError')
      data.set(key, value)
    },
    removeItem: key => void data.delete(key)
  }
  return { storage, data }
}

describe('createLocalHistoryRepository', () => {
  test('grava, lista e sobrevive a uma nova instância (como um F5)', async () => {
    const { storage } = memoryStorage()
    await createLocalHistoryRepository(() => storage).add(item('a'))
    await createLocalHistoryRepository(() => storage).add(item('b'))
    const items = await createLocalHistoryRepository(() => storage).list()
    expect(items.map(i => i.config.data)).toEqual(['b', 'a'])
  })

  test('grava no formato versionado, na chave do projeto', async () => {
    const { storage, data } = memoryStorage()
    await createLocalHistoryRepository(() => storage).add(item('a'))
    expect(JSON.parse(data.get(HISTORY_STORAGE_KEY)!)).toEqual({ version: 1, items: [item('a')] })
  })

  test('respeita o limite', async () => {
    const { storage } = memoryStorage()
    const repo = createLocalHistoryRepository(() => storage, { limit: 2 })
    for (const data of ['a', 'b', 'c']) await repo.add(item(data))
    expect((await repo.list()).map(i => i.config.data)).toEqual(['c', 'b'])
  })

  test('armazenamento corrompido não quebra: lista vazia e a próxima gravação sobrescreve', async () => {
    const { storage } = memoryStorage({ [HISTORY_STORAGE_KEY]: '{quebrado' })
    const repo = createLocalHistoryRepository(() => storage)
    expect(await repo.list()).toEqual([])
    expect(await repo.add(item('a'))).toEqual([item('a')])
  })

  test('remove e limpa', async () => {
    const { storage, data } = memoryStorage({ [HISTORY_STORAGE_KEY]: serializeHistory([item('a'), item('b')]) })
    const repo = createLocalHistoryRepository(() => storage)
    expect((await repo.remove('id-a')).map(i => i.id)).toEqual(['id-b'])
    await repo.clear()
    expect(data.has(HISTORY_STORAGE_KEY)).toBe(false)
    expect(await repo.list()).toEqual([])
  })

  test('replace troca o item, mantém o id, põe no topo e grava', async () => {
    const { storage, data } = memoryStorage({ [HISTORY_STORAGE_KEY]: serializeHistory([item('a'), item('b')]) })
    const repo = createLocalHistoryRepository(() => storage)
    const edited = { ...item('b editado'), id: 'id-b' }
    const saved = await repo.replace(edited)
    expect(saved.map(i => [i.id, i.config.data])).toEqual([['id-b', 'b editado'], ['id-a', 'a']])
    expect(JSON.parse(data.get(HISTORY_STORAGE_KEY)!).items).toEqual(saved)
  })

  test('replace com armazenamento bloqueado lança HistoryStorageError', async () => {
    const repo = createLocalHistoryRepository(() => {
      throw new DOMException('bloqueado', 'SecurityError')
    })
    await expect(repo.replace(item('a'))).rejects.toBeInstanceOf(HistoryStorageError)
  })

  test('sem espaço, tira os mais antigos e tenta de novo', async () => {
    const { storage } = memoryStorage({ [HISTORY_STORAGE_KEY]: serializeHistory([item('b'), item('a')]) }, 2)
    const saved = await createLocalHistoryRepository(() => storage).add(item('c'))
    expect(saved.map(i => i.config.data)).toEqual(['c', 'b'])
  })

  test('armazenamento bloqueado: lista vazia, e gravar lança HistoryStorageError', async () => {
    const repo = createLocalHistoryRepository(() => {
      throw new DOMException('bloqueado', 'SecurityError')
    })
    expect(await repo.list()).toEqual([])
    await expect(repo.add(item('a'))).rejects.toBeInstanceOf(HistoryStorageError)
    await expect(repo.clear()).rejects.toBeInstanceOf(HistoryStorageError)
  })
})
