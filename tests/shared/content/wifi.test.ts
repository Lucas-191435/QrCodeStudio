import { describe, expect, test } from 'bun:test'
import type { WifiFields } from '../../../shared/types/content'
import { buildContent } from '../../../shared/utils/content'

const wifi = (overrides: Partial<WifiFields> = {}) =>
  buildContent('wifi', { ssid: 'Casa', security: 'WPA', password: 'senha123', hidden: false, ...overrides })

const SSID_LONG = 'O nome da rede é longo demais. O limite é 32 caracteres, e acentos contam em dobro.'
const WPA_ERROR = 'A senha WPA tem de 8 a 63 caracteres, sem acentos.'
const WEP_ERROR = 'A senha WEP tem 5 ou 13 caracteres, ou 10 ou 26 dígitos hexadecimais.'

describe('montagem do Wi-Fi', () => {
  test('rede WPA', () => {
    expect(wifi()).toEqual({ ok: true, data: 'WIFI:T:WPA;S:Casa;P:senha123;;' })
  })

  test('rede aberta não leva a senha, mesmo se ela ficou preenchida', () => {
    expect(wifi({ security: 'nopass' })).toEqual({ ok: true, data: 'WIFI:T:nopass;S:Casa;;' })
  })

  test('rede oculta', () => {
    expect(wifi({ hidden: true })).toEqual({ ok: true, data: 'WIFI:T:WPA;S:Casa;P:senha123;H:true;;' })
  })

  test('escapa os separadores no nome (exemplo do ZXing) e na senha', () => {
    expect(wifi({ ssid: '"foo;bar\\baz"', password: 'a,b:c;d"e' })).toEqual({
      ok: true,
      data: 'WIFI:T:WPA;S:\\"foo\\;bar\\\\baz\\";P:a\\,b\\:c\\;d\\"e;;'
    })
  })

  test('mantém acentos e espaços nas pontas', () => {
    expect(wifi({ ssid: ' Café ', password: ' senha 12 ' })).toEqual({
      ok: true,
      data: 'WIFI:T:WPA;S: Café ;P: senha 12 ;;'
    })
  })
})

describe('validação do Wi-Fi', () => {
  test('nome da rede: obrigatório e até 32 bytes', () => {
    expect(wifi({ ssid: '' })).toEqual({ ok: false, errors: { ssid: 'Preencha o nome da rede.' } })
    expect(wifi({ ssid: `${'a'.repeat(30)}é` }).ok).toBe(true)
    expect(wifi({ ssid: `${'a'.repeat(31)}é` })).toEqual({ ok: false, errors: { ssid: SSID_LONG } })
  })

  test('senha WPA', () => {
    for (const password of ['a'.repeat(8), 'a'.repeat(63), 'aF'.repeat(32)]) {
      expect(wifi({ password }).ok).toBe(true)
    }
    for (const password of ['', 'a'.repeat(7), 'z'.repeat(64), 'a'.repeat(65), 'senhação']) {
      expect(wifi({ password })).toEqual({ ok: false, errors: { password: WPA_ERROR } })
    }
  })

  test('senha WEP', () => {
    for (const password of ['abcde', 'z'.repeat(13), '0123456789', 'aF'.repeat(13)]) {
      expect(wifi({ security: 'WEP', password }).ok).toBe(true)
    }
    for (const password of ['', 'abcd', 'z'.repeat(10), 'z'.repeat(26), 'açaí!']) {
      expect(wifi({ security: 'WEP', password })).toEqual({ ok: false, errors: { password: WEP_ERROR } })
    }
  })

  test('devolve os erros de todos os campos de uma vez', () => {
    expect(wifi({ ssid: '', password: '' })).toEqual({
      ok: false,
      errors: { ssid: 'Preencha o nome da rede.', password: WPA_ERROR }
    })
  })
})
