import { describe, expect, test } from 'bun:test'
import {
  contentBytes,
  emptyQrFormState,
  type QrFormState,
  toQrFormState,
  validateQrForm,
  visitedContentErrors
} from '../../app/utils/qr-form'
import type { Content } from '../../shared/types/content'
import type { QrConfig } from '../../shared/types/qr'
import { QR_DATA_MAX_BYTES } from '../../shared/utils/qr-options'

const config = (data: string): QrConfig => ({ data, size: 500, color: '#012d3d', bgColor: '#ffede5', format: 'svg' })
const wifi: Content = { type: 'wifi', fields: { ssid: 'Casa', security: 'WPA', password: 'senha123', hidden: false } }
const contents: [Content, string][] = [
  [{ type: 'text', fields: { text: '  olá\nmundo ' } }, '  olá\nmundo '],
  [{ type: 'url', fields: { url: 'supranet.com.br' } }, 'https://supranet.com.br'],
  [wifi, 'WIFI:T:WPA;S:Casa;P:senha123;;']
]
const withText = (text: string, overrides: Partial<QrFormState> = {}): QrFormState => {
  const state = emptyQrFormState()
  return { ...state, contents: { ...state.contents, text: { text } }, ...overrides }
}

describe('toQrFormState', () => {
  test('abrir um item e validar devolve a mesma Configuração e os mesmos campos', () => {
    for (const [content, data] of contents) {
      expect(validateQrForm(toQrFormState({ config: config(data), content }))).toEqual({ ok: true, config: config(data), content })
    }
  })

  test('troca só os campos do tipo do item', () => {
    const state = toQrFormState({ config: config('x'), content: wifi }, withText('rascunho'))
    expect(state.contentType).toBe('wifi')
    expect(state.contents.wifi).toEqual(wifi.fields)
    expect(state.contents.text).toEqual({ text: 'rascunho' })
  })

  test('digitar no formulário não muda o item', () => {
    const state = toQrFormState({ config: config('x'), content: wifi })
    state.contents.wifi.ssid = 'Outra'
    expect(wifi.fields).toMatchObject({ ssid: 'Casa' })
  })
})

describe('chaves Pix guardadas por tipo', () => {
  const pix: Content = {
    type: 'pix',
    fields: { keyType: 'email', key: 'a@b.com', name: 'Ana', city: 'Natal', amount: '', txid: '', description: '' }
  }
  const previous = emptyQrFormState()
  previous.pixKeys.cpf = '123.456.789-09'

  test('abrir um Pix esquece as chaves digitadas antes; abrir outro tipo, não', () => {
    expect(toQrFormState({ config: config('x'), content: pix }, previous).pixKeys.cpf).toBe('')
    expect(toQrFormState({ config: config('x'), content: wifi }, previous).pixKeys.cpf).toBe('123.456.789-09')
  })
})

describe('validateQrForm', () => {
  test('o formulário vazio só acusa o Conteúdo', () => {
    expect(validateQrForm(emptyQrFormState())).toEqual({
      ok: false,
      errors: {},
      contentErrors: { text: { text: 'Digite um texto para gerar o QR Code.' } }
    })
  })

  test('acusa o Conteúdo e as opções de uma vez', () => {
    const result = validateQrForm(withText('', { size: '5', bgColor: '#000000' }))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(Object.keys(result.errors)).toEqual(['size', 'bgColor'])
    expect(result.contentErrors.text).toBeDefined()
  })

  test('texto montado acima do limite acusa em data', () => {
    const result = validateQrForm(withText('a'.repeat(QR_DATA_MAX_BYTES + 1)))
    expect(result).toMatchObject({ ok: false, contentErrors: {}, errors: { data: expect.stringContaining('longo demais') } })
  })

  test('só valida o tipo escolhido', () => {
    const state = withText('olá')
    state.contents.url.url = 'inválida'
    expect(validateQrForm(state).ok).toBe(true)
  })

  test('o conteúdo devolvido não muda se o formulário mudar depois', () => {
    const state = withText('antes')
    const result = validateQrForm(state)
    state.contents.text.text = 'depois'
    expect(result).toMatchObject({ ok: true, content: { fields: { text: 'antes' } } })
  })
})

describe('visitedContentErrors', () => {
  const state = emptyQrFormState()
  state.contentType = 'wifi'
  state.contents.wifi.password = 'curta'
  const errors = { wifi: { ssid: 'vazio', password: 'curta demais' } }

  test('só acusa campo visitado e preenchido', () => {
    expect(visitedContentErrors(state, errors, new Set())).toEqual({ wifi: {} })
    expect(visitedContentErrors(state, errors, new Set(['ssid']))).toEqual({ wifi: {} })
    expect(visitedContentErrors(state, errors, new Set(['ssid', 'password']))).toEqual({ wifi: { password: 'curta demais' } })
  })
})

test('contentBytes conta o texto montado, com o https:// e o escape', () => {
  const state = emptyQrFormState()
  expect(contentBytes(state)).toBe(0)
  state.contentType = 'url'
  state.contents.url.url = 'a.com'
  expect(contentBytes(state)).toBe('https://a.com'.length)
})
