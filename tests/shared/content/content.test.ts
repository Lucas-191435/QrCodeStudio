import { describe, expect, test } from 'bun:test'
import type { Content, ContentFieldsMap, ContentType } from '../../../shared/types/content'
import { buildContent, CONTENT_CODECS, readContent, summarizeContent, summaryText } from '../../../shared/utils/content'

function dataOf<T extends ContentType>(type: T, fields: ContentFieldsMap[T]): string {
  const result = buildContent(type, fields)
  if (!result.ok) throw new Error(JSON.stringify(result.errors))
  return result.data
}

const SECRET = 'pao;de;queijo'
const wifi: Content = {
  type: 'wifi',
  fields: { ssid: ' Café "da" Praça 😀\\', security: 'WPA', password: SECRET, hidden: true }
}
const asText = (data: string): Content => ({ type: 'text', fields: { text: data } })

describe('tipo Texto', () => {
  test('mantém espaços nas pontas e quebras de linha', () => {
    expect(buildContent('text', { text: '  olá\nmundo  ' })).toEqual({ ok: true, data: '  olá\nmundo  ' })
  })

  test('só espaços conta como vazio', () => {
    expect(buildContent('text', { text: ' \n ' }))
      .toEqual({ ok: false, errors: { text: 'Digite um texto para gerar o QR Code.' } })
  })
})

test('os campos vazios de cada tipo não geram QR Code, mas são legíveis', () => {
  for (const codec of Object.values(CONTENT_CODECS)) {
    expect(codec.read(codec.empty())).toEqual(codec.empty())
  }
  expect(buildContent('text', CONTENT_CODECS.text.empty()).ok).toBe(false)
  expect(buildContent('url', CONTENT_CODECS.url.empty()).ok).toBe(false)
  expect(buildContent('wifi', CONTENT_CODECS.wifi.empty()).ok).toBe(false)
  expect(buildContent('contact', CONTENT_CODECS.contact.empty()).ok).toBe(false)
  expect(buildContent('whatsapp', CONTENT_CODECS.whatsapp.empty()).ok).toBe(false)
  expect(buildContent('app-store', CONTENT_CODECS['app-store'].empty()).ok).toBe(false)
  expect(buildContent('pix', CONTENT_CODECS.pix.empty()).ok).toBe(false)
})

describe('readContent', () => {
  test('devolve os campos como foram digitados, depois de passar por JSON', () => {
    const cases: [Content, string][] = [
      [asText('  olá\n'), '  olá\n'],
      [{ type: 'url', fields: { url: 'supranet.com.br' } }, 'https://supranet.com.br'],
      [wifi, dataOf('wifi', wifi.fields)]
    ]
    for (const [content, data] of cases) {
      expect(readContent(JSON.parse(JSON.stringify(content)), data)).toEqual(content)
    }
  })

  test('descarta propriedades desconhecidas', () => {
    expect(readContent({ type: 'url', fields: { url: 'a.com', x: 1 }, y: 2 }, 'https://a.com'))
      .toEqual({ type: 'url', fields: { url: 'a.com' } })
  })

  test('item antigo, sem tipo, abre em Texto, mesmo sendo link ou Wi-Fi', () => {
    for (const data of ['https://a.com', 'WIFI:T:WPA;S:Casa;P:senha123;;', ' olá ']) {
      expect(readContent(undefined, data)).toEqual(asText(data))
    }
  })

  test.each([
    [null], ['url'], [1], [[]], [{}],
    [{ type: 'pix', fields: {} }],
    [{ type: 'toString', fields: {} }],
    [{ type: '__proto__', fields: {} }],
    [{ type: 'url' }],
    [{ type: 'url', fields: null }],
    [{ type: 'url', fields: { url: 1 } }],
    [{ type: 'wifi', fields: { ssid: 'Casa', security: 'WPA3', password: 'senha123', hidden: false } }],
    [{ type: 'wifi', fields: { ssid: 'Casa', security: 'WPA', password: 'senha123', hidden: 'false' } }],
    [{ type: 'url', fields: { url: 'https://outro.com' } }],
    [{ type: 'url', fields: { url: 'inválida' } }]
  ])('conteúdo estragado ou que não bate vira Texto: %j', (value) => {
    expect(readContent(value, 'https://a.com')).toEqual(asText('https://a.com'))
  })
})

describe('Resumo', () => {
  test('Wi-Fi mostra o tipo e a rede, sem a senha', () => {
    const content: Content = { type: 'wifi', fields: { ...wifi.fields, ssid: 'Café da Praça' } }
    const summary = summarizeContent(content)
    expect(summary).toEqual({ type: 'wifi', label: 'Wi-Fi', text: 'Café da Praça' })
    expect(summaryText(content)).toBe('Wi-Fi: Café da Praça')
    expect(JSON.stringify(summary)).not.toContain(SECRET)
  })

  test('Texto e URL mostram só o conteúdo', () => {
    expect(summaryText(asText('Olá'))).toBe('Olá')
    expect(summaryText({ type: 'url', fields: { url: 'a.com' } })).toBe('https://a.com')
  })
})
