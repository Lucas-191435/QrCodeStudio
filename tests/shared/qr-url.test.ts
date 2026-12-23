import { describe, expect, test } from 'bun:test'
import type { QrConfig } from '../../shared/types/qr'
import { QR_THUMBNAIL_SIZE } from '../../shared/utils/qr-options'
import { buildGoQrUrl, buildProxyUrl, buildThumbnailUrl, GOQR_BASE_URL } from '../../shared/utils/qr-url'

const config: QrConfig = {
  data: 'https://example.com/?a=1&b=2',
  size: 300,
  color: '#ff0000',
  bgColor: '#ffffff',
  format: 'svg'
}

function queryOf(url: string): URLSearchParams {
  return new URL(url, 'http://localhost').searchParams
}

describe('buildGoQrUrl', () => {
  test('monta a URL com os parâmetros que a API espera', () => {
    const url = buildGoQrUrl(config)
    expect(url.startsWith(`${GOQR_BASE_URL}?`)).toBe(true)

    const query = queryOf(url)
    expect(query.get('data')).toBe(config.data)
    expect(query.get('size')).toBe('300x300')
    expect(query.get('color')).toBe('ff0000')
    expect(query.get('bgcolor')).toBe('ffffff')
    expect(query.get('format')).toBe('svg')
  })

  test('tira o # das cores', () => {
    expect(buildGoQrUrl(config)).not.toContain('%23')
  })

  test('codifica caracteres especiais do Conteúdo', () => {
    const url = buildGoQrUrl({ ...config, data: 'a b&c=d#e+f/ç😀' })
    expect(url).toContain('data=a%20b%26c%3Dd%23e%2Bf%2F%C3%A7%F0%9F%98%80&')
    expect(queryOf(url).get('data')).toBe('a b&c=d#e+f/ç😀')
  })

  test('usa a base informada', () => {
    expect(buildGoQrUrl(config, 'http://qr.test/create/').startsWith('http://qr.test/create/?data=')).toBe(true)
  })
})

describe('buildProxyUrl', () => {
  test('aponta para /api/qr com as chaves da Configuração', () => {
    const url = buildProxyUrl(config)
    expect(url.startsWith('/api/qr?')).toBe(true)

    const query = queryOf(url)
    expect(Object.fromEntries(query)).toEqual({
      data: config.data,
      size: '300',
      color: '#ff0000',
      bgColor: '#ffffff',
      format: 'svg'
    })
  })

  test('codifica o # das cores como %23, sem cortar a URL', () => {
    const url = buildProxyUrl(config)
    expect(url).toContain('color=%23ff0000')
    expect(url).toContain('bgColor=%23ffffff')
    expect(url).not.toContain('#')
  })
})

describe('buildThumbnailUrl', () => {
  test('usa tamanho fixo e PNG, mantendo Conteúdo e cores', () => {
    const query = queryOf(buildThumbnailUrl({ ...config, size: 1000 }))
    expect(query.get('size')).toBe(String(QR_THUMBNAIL_SIZE))
    expect(query.get('format')).toBe('png')
    expect(query.get('data')).toBe(config.data)
    expect(query.get('color')).toBe('#ff0000')
  })
})
