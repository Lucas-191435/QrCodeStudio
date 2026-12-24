import { describe, expect, test } from 'bun:test'
import type { Content } from '../../shared/types/content'
import type { HistoryItem } from '../../shared/types/history'
import type { QrConfig } from '../../shared/types/qr'
import {
  addToHistory,
  createHistoryId,
  createHistoryItem,
  evictedByAdding,
  findSameConfig,
  HISTORY_LIMIT,
  parseHistoryItem,
  parseStoredHistory,
  replaceInHistory,
  sameQrConfig,
  serializeHistory
} from '../../shared/utils/history'

const config = (data: string, overrides: Partial<QrConfig> = {}): QrConfig =>
  ({ data, size: 300, color: '#000000', bgColor: '#ffffff', format: 'png', ...overrides })

const asText = (data: string): Content => ({ type: 'text', fields: { text: data } })

const item = (data: string, overrides: Partial<QrConfig> = {}): HistoryItem =>
  ({ id: `id-${data}-${overrides.size ?? 300}`, config: config(data, overrides), content: asText(data), createdAt: '2026-12-22T10:00:00.000Z' })

describe('sameQrConfig', () => {
  test('compara todos os campos', () => {
    expect(sameQrConfig(config('a'), config('a'))).toBe(true)
    expect(sameQrConfig(config('a'), config('b'))).toBe(false)
    expect(sameQrConfig(config('a'), config('a', { size: 500 }))).toBe(false)
    expect(sameQrConfig(config('a'), config('a', { color: '#012d3d' }))).toBe(false)
    expect(sameQrConfig(config('a'), config('a', { bgColor: '#f3f1ec' }))).toBe(false)
    expect(sameQrConfig(config('a'), config('a', { format: 'svg' }))).toBe(false)
  })
})

describe('evictedByAdding', () => {
  const full = Array.from({ length: HISTORY_LIMIT }, (_, i) => item(`q${i}`))

  test('com o histórico cheio, é o mesmo item que o addToHistory tira', () => {
    const evicted = evictedByAdding(full, config('novo'))
    expect(evicted).toEqual(full.at(-1)!)
    expect(addToHistory(full, item('novo'))).not.toContainEqual(evicted!)
  })

  test('com espaço, ou se a Configuração já está salva, ninguém sai', () => {
    expect(evictedByAdding([], config('novo'))).toBeNull()
    expect(evictedByAdding(full.slice(1), config('novo'))).toBeNull()
    expect(evictedByAdding(full, config('q3'))).toBeNull()
  })
})

describe('addToHistory', () => {
  test('põe o novo no topo', () => {
    const result = addToHistory([item('a')], item('b'))
    expect(result.map(i => i.config.data)).toEqual(['b', 'a'])
  })

  test('a mesma Configuração sobe para o topo, sem duplicar', () => {
    const repeated = { ...item('a'), id: 'novo' }
    const result = addToHistory([item('c'), item('b'), item('a')], repeated)
    expect(result.map(i => i.id)).toEqual(['novo', 'id-c-300', 'id-b-300'])
  })

  test('mesmo conteúdo com outro tamanho é outro item', () => {
    expect(addToHistory([item('a')], item('a', { size: 500 }))).toHaveLength(2)
  })

  test('corta no limite, tirando os mais antigos', () => {
    const items = Array.from({ length: HISTORY_LIMIT }, (_, i) => item(`q${i}`))
    const result = addToHistory(items, item('novo'))
    expect(result).toHaveLength(HISTORY_LIMIT)
    expect(result[0]!.config.data).toBe('novo')
    expect(result.at(-1)!.config.data).toBe(`q${HISTORY_LIMIT - 2}`)
  })

  test('não altera a lista recebida', () => {
    const items = [item('a')]
    addToHistory(items, item('b'))
    expect(items).toHaveLength(1)
  })
})

describe('replaceInHistory', () => {
  const edited = (id: string, data: string): HistoryItem => ({ id, config: config(data), content: asText(data), createdAt: '2026-12-23T10:00:00.000Z' })

  test('troca o item de mesmo id e o põe no topo, mantendo o id', () => {
    const result = replaceInHistory([item('a'), item('b'), item('c')], edited('id-c-300', 'c editado'))
    expect(result.map(i => i.id)).toEqual(['id-c-300', 'id-a-300', 'id-b-300'])
    expect(result[0]!.config.data).toBe('c editado')
    expect(result[0]!.createdAt).toBe('2026-12-23T10:00:00.000Z')
  })

  test('não duplica', () => {
    expect(replaceInHistory([item('a'), item('b')], edited('id-b-300', 'b2'))).toHaveLength(2)
  })

  test('id que não existe mais entra como novo, no topo', () => {
    const result = replaceInHistory([item('a')], edited('sumiu', 'novo'))
    expect(result.map(i => i.id)).toEqual(['sumiu', 'id-a-300'])
  })

  test('outro item com a mesma Configuração sai', () => {
    const result = replaceInHistory([item('a'), item('b')], edited('id-b-300', 'a'))
    expect(result.map(i => i.id)).toEqual(['id-b-300'])
  })

  test('corta no limite', () => {
    expect(replaceInHistory([item('a'), item('b'), item('c')], edited('novo', 'd'), 2).map(i => i.config.data)).toEqual(['d', 'a'])
  })
})

describe('findSameConfig', () => {
  test('acha a mesma Configuração, ignorando o próprio item', () => {
    const items = [item('a'), item('b')]
    expect(findSameConfig(items, config('b'))?.id).toBe('id-b-300')
    expect(findSameConfig(items, config('b'), 'id-b-300')).toBeUndefined()
    expect(findSameConfig(items, config('z'))).toBeUndefined()
  })
})

describe('createHistoryItem / createHistoryId', () => {
  test('cria item com id único e data ISO', () => {
    const now = new Date('2026-12-22T12:00:00.000Z')
    const created = createHistoryItem(config('a'), asText('a'), now)
    expect(created.createdAt).toBe('2026-12-22T12:00:00.000Z')
    expect(created.config).toEqual(config('a'))
    expect(createHistoryId()).not.toBe(createHistoryId())
    expect(createHistoryItem(config('a'), asText('a'), now, 'fixo').id).toBe('fixo')
  })
})

describe('parseHistoryItem', () => {
  test('aceita item válido e normaliza as cores', () => {
    const raw = { id: 'x', createdAt: '2026-12-22T10:00:00.000Z', config: { ...config('a'), color: '012D3D' } }
    expect(parseHistoryItem(raw)?.config.color).toBe('#012d3d')
  })

  test.each([
    ['nulo', null],
    ['texto', 'oi'],
    ['sem id', { createdAt: '2026-12-22T10:00:00.000Z', config: config('a') }],
    ['data inválida', { id: 'x', createdAt: 'ontem', config: config('a') }],
    ['sem config', { id: 'x', createdAt: '2026-12-22T10:00:00.000Z' }],
    ['config inválida', { id: 'x', createdAt: '2026-12-22T10:00:00.000Z', config: config('a', { size: 5000 }) }]
  ])('rejeita %s', (_, raw) => {
    expect(parseHistoryItem(raw)).toBeNull()
  })
})

describe('parseStoredHistory / serializeHistory', () => {
  test('ida e volta', () => {
    const items = [item('a'), item('b')]
    expect(parseStoredHistory(serializeHistory(items))).toEqual(items)
  })

  test.each([
    ['vazio', null],
    ['JSON inválido', '{quebrado'],
    ['versão desconhecida', JSON.stringify({ version: 2, items: [item('a')] })],
    ['sem lista', JSON.stringify({ version: 1 })],
    ['array solto', JSON.stringify([item('a')])]
  ])('%s vira lista vazia', (_, raw) => {
    expect(parseStoredHistory(raw)).toEqual([])
  })

  test('descarta itens inválidos e repetidos, e corta no limite', () => {
    const raw = JSON.stringify({ version: 1, items: [item('a'), { id: 'ruim' }, { ...item('a'), id: 'repetido' }, item('b'), item('c')] })
    expect(parseStoredHistory(raw, 2).map(i => i.id)).toEqual(['id-a-300', 'id-b-300'])
  })
})

describe('tipo e campos no histórico salvo', () => {
  const wifi: Content = { type: 'wifi', fields: { ssid: ' Café ', security: 'WPA', password: 'pao;de;queijo', hidden: true } }
  const contents: [Content, string][] = [
    [asText('  olá\nmundo '), '  olá\nmundo '],
    [{ type: 'url', fields: { url: 'supranet.com.br' } }, 'https://supranet.com.br'],
    [wifi, 'WIFI:T:WPA;S: Café ;P:pao\\;de\\;queijo;H:true;;']
  ]

  test('salvar e ler devolve os campos como foram digitados', () => {
    const items = contents.map(([content, data], i) => ({ ...item(data), id: String(i), content }))
    expect(parseStoredHistory(serializeHistory(items))).toEqual(items)
  })

  test('histórico gravado antes de existir o tipo abre inteiro, tudo em Texto', () => {
    const datas = ['olá', 'https://supranet.com.br', 'WIFI:T:WPA;S:Casa;P:senha123;;']
    const old = datas.map((data, i) => ({ id: String(i), config: config(data), createdAt: '2026-12-22T10:00:00.000Z' }))
    const result = parseStoredHistory(JSON.stringify({ version: 1, items: old }))
    expect(result.map(i => i.content)).toEqual(datas.map(asText))
    expect(result.map(i => i.config.data)).toEqual(datas)
  })

  test('campos que não montam o Conteúdo salvo não descartam o item', () => {
    const broken = { ...item('https://a.com'), content: { type: 'url', fields: { url: 'https://b.com' } } }
    expect(parseHistoryItem(broken)?.content).toEqual(asText('https://a.com'))
  })
})
