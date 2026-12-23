import { describe, expect, test } from 'bun:test'
import { buildContent } from '../../../shared/utils/content'
import { normalizeUrl, URL_ERROR } from '../../../shared/utils/content/url'

describe('normalizeUrl', () => {
  test.each([
    'https://supranet.com.br',
    'http://a.com/x?y=1#z',
    'HTTPS://A.com',
    'http://192.168.0.1',
    'http://192.168.0.1:8080/a',
    'http://localhost:3000',
    'http://[::1]:3000/',
    'https://café.com.br/pão',
    'https://a.com/@perfil'
  ])('aceita %s sem reescrever', (url) => {
    expect(normalizeUrl(url)).toBe(url)
  })

  test.each([
    ['supranet.com.br', 'https://supranet.com.br'],
    ['supranet.com.br:8080/a', 'https://supranet.com.br:8080/a'],
    ['  https://a.com  ', 'https://a.com'],
    ['a.com/?u=https://b.com', 'https://a.com/?u=https://b.com']
  ])('completa %p', (raw, expected) => {
    expect(normalizeUrl(raw)).toBe(expected)
  })

  test.each([
    '', '   ', 'teste', '123', 'https://', 'https://a..b', 'https://.com',
    'ftp://a.com', 'javascript:alert(1)', 'mailto:a@b.com', 'a@b.com', '@a.com',
    'https://u:p@a.com', 'https://u@a.com', 'https://a.com/x y', 'https://a.com/x\ny', 'http://10.1'
  ])('recusa %p', (url) => {
    expect(normalizeUrl(url)).toBeNull()
  })
})

describe('tipo URL', () => {
  test('monta a URL completa', () => {
    expect(buildContent('url', { url: 'supranet.com.br' })).toEqual({ ok: true, data: 'https://supranet.com.br' })
  })

  test('distingue vazio de inválido', () => {
    expect(buildContent('url', { url: ' ' })).toEqual({ ok: false, errors: { url: 'Preencha a URL.' } })
    expect(buildContent('url', { url: 'teste' })).toEqual({ ok: false, errors: { url: URL_ERROR } })
  })
})
