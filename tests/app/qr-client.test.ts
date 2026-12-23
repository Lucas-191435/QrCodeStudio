import { describe, expect, test } from 'bun:test'
import type { QrConfig } from '../../shared/types/qr'
import { fetchQrBlob, QrRequestError, toQrError } from '../../app/utils/qr-client'

const config: QrConfig = { data: 'teste', size: 300, color: '#000000', bgColor: '#ffffff', format: 'png' }

const json = (status: number, body: unknown) => async () =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

async function failureOf(promise: Promise<unknown>): Promise<QrRequestError> {
  try {
    await promise
  }
  catch (error) {
    if (error instanceof QrRequestError) return error
    throw error
  }
  throw new Error('era esperado um QrRequestError')
}

describe('fetchQrBlob', () => {
  test('chama o proxy com a Configuração e devolve a imagem', async () => {
    let calledUrl = ''
    const blob = await fetchQrBlob(config, {
      fetch: async (url) => {
        calledUrl = url
        return new Response(new Blob(['png'], { type: 'image/png' }))
      }
    })
    expect(calledUrl).toBe('/api/qr?data=teste&size=300&color=%23000000&bgColor=%23ffffff&format=png')
    expect(blob.type).toBe('image/png')
  })

  test('usa o QrError que o proxy manda em `data`', async () => {
    const error = await failureOf(fetchQrBlob(config, {
      fetch: json(400, { statusCode: 400, data: { code: 'invalid-config', message: 'Tamanho inválido.', field: 'size' } })
    }))
    expect(error.qrError).toEqual({ code: 'invalid-config', message: 'Tamanho inválido.', field: 'size' })
  })

  test('sem QrError no corpo, classifica pelo status', async () => {
    expect((await failureOf(fetchQrBlob(config, { fetch: json(504, {}) }))).qrError.code).toBe('timeout')
    expect((await failureOf(fetchQrBlob(config, { fetch: json(500, { data: { code: 'outro' } }) }))).qrError.code).toBe('upstream')
    const html = async () => new Response('<html>erro</html>', { status: 502, headers: { 'content-type': 'text/html' } })
    expect((await failureOf(fetchQrBlob(config, { fetch: html }))).qrError.code).toBe('upstream')
  })

  test('429: usa o QrError do proxy e, sem corpo, o Retry-After', async () => {
    const fromProxy = await failureOf(fetchQrBlob(config, {
      fetch: json(429, { data: { code: 'rate-limited', message: 'Espere 12 segundos.', retryAfterSeconds: 12 } })
    }))
    expect(fromProxy.qrError).toEqual({ code: 'rate-limited', message: 'Espere 12 segundos.', retryAfterSeconds: 12 })

    const bare = async () => new Response('Too Many Requests', { status: 429, headers: { 'retry-after': '30' } })
    const fromHeader = await failureOf(fetchQrBlob(config, { fetch: bare }))
    expect(fromHeader.qrError).toEqual({ code: 'rate-limited', message: 'Muitas tentativas em pouco tempo. Espere 30 segundos e tente de novo.', retryAfterSeconds: 30 })

    const noHeader = async () => new Response('', { status: 429 })
    expect((await failureOf(fetchQrBlob(config, { fetch: noHeader }))).qrError.message).toContain('Espere um pouco')
  })

  test('falha de rede vira network', async () => {
    const error = await failureOf(fetchQrBlob(config, {
      fetch: async () => {
        throw new TypeError('Failed to fetch')
      }
    }))
    expect(error.qrError.code).toBe('network')
  })

  test('timeout do navegador vira timeout', async () => {
    const error = await failureOf(fetchQrBlob(config, {
      timeoutMs: 10,
      fetch: (_url, init) => new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(init.signal?.reason))
      })
    }))
    expect(error.qrError.code).toBe('timeout')
  })

  test('200 sem imagem vira upstream', async () => {
    const text = async () => new Response('ok', { headers: { 'content-type': 'text/plain' } })
    expect((await failureOf(fetchQrBlob(config, { fetch: text }))).qrError.code).toBe('upstream')
  })
})

describe('toQrError', () => {
  test('mantém o QrError de um QrRequestError e esconde erros crus', () => {
    expect(toQrError(new QrRequestError({ code: 'network', message: 'x' }))).toEqual({ code: 'network', message: 'x' })
    expect(toQrError(new Error('stack interna')).code).toBe('upstream')
  })
})
