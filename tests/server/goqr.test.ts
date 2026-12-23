import { describe, expect, test } from 'bun:test'
import type { QrConfig } from '../../shared/types/qr'
import { fetchQrImage, GoQrError } from '../../server/utils/goqr'

const config: QrConfig = { data: 'teste', size: 300, color: '#000000', bgColor: '#ffffff', format: 'png' }

/** PNG mínimo: assinatura + início do chunk IHDR com largura e altura. */
function png(width: number, height: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(33)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const view = new DataView(bytes.buffer)
  view.setUint32(8, 13)
  bytes.set([0x49, 0x48, 0x44, 0x52], 12)
  view.setUint32(16, width)
  view.setUint32(20, height)
  return bytes
}

function respond(body: BodyInit | null, status: number, contentType: string) {
  return async () => new Response(body, { status, headers: { 'content-type': contentType } })
}

async function failureOf(promise: Promise<unknown>): Promise<GoQrError> {
  try {
    await promise
  }
  catch (error) {
    if (error instanceof GoQrError) return error
    throw error
  }
  throw new Error('era esperado um GoQrError')
}

describe('fetchQrImage', () => {
  test('chama a URL do goQR montada com a Configuração e a base informada', async () => {
    let calledUrl = ''
    await fetchQrImage(config, {
      baseUrl: 'http://qr.test/',
      fetch: async (url) => {
        calledUrl = url
        return new Response(png(300, 300), { headers: { 'content-type': 'image/png' } })
      }
    })
    expect(calledUrl).toBe('http://qr.test/?data=teste&size=300x300&color=000000&bgcolor=ffffff&format=png')
  })

  test('devolve a imagem quando tipo e dimensões batem', async () => {
    const image = await fetchQrImage(config, { fetch: respond(png(300, 300), 200, 'image/png') })
    expect(image.contentType).toBe('image/png')
    expect(image.body.length).toBe(33)
  })

  test('aceita SVG e JPEG pelo tipo, ignorando parâmetros do content-type', async () => {
    const svg = await fetchQrImage({ ...config, format: 'svg' }, { fetch: respond('<svg/>', 200, 'image/svg+xml; charset=utf-8') })
    expect(svg.contentType).toBe('image/svg+xml')
    const jpeg = await fetchQrImage({ ...config, format: 'jpeg' }, { fetch: respond('jpeg', 200, 'image/jpeg') })
    expect(jpeg.contentType).toBe('image/jpeg')
  })

  test('status de erro do goQR vira upstream 502', async () => {
    const error = await failureOf(fetchQrImage(config, { fetch: respond('malformed request', 400, 'text/plain') }))
    expect(error.statusCode).toBe(502)
    expect(error.qrError.code).toBe('upstream')
  })

  test('detecta a imagem "ERROR" do goQR: PNG 200x200 no lugar do tamanho pedido', async () => {
    const error = await failureOf(fetchQrImage(config, { fetch: respond(png(200, 200), 200, 'image/png') }))
    expect(error.qrError.code).toBe('upstream')
  })

  test('detecta a imagem "ERROR" do goQR: PNG quando o formato pedido era SVG', async () => {
    const error = await failureOf(fetchQrImage({ ...config, format: 'svg' }, { fetch: respond(png(200, 200), 200, 'image/png') }))
    expect(error.qrError.code).toBe('upstream')
  })

  test('corpo vazio ou não-imagem vira upstream', async () => {
    expect((await failureOf(fetchQrImage(config, { fetch: respond(null, 200, 'image/png') }))).qrError.code).toBe('upstream')
    expect((await failureOf(fetchQrImage(config, { fetch: respond('<html>', 200, 'text/html') }))).qrError.code).toBe('upstream')
  })

  test('falha de rede vira upstream 502', async () => {
    const error = await failureOf(fetchQrImage(config, {
      fetch: async () => {
        throw new TypeError('fetch failed')
      }
    }))
    expect(error.statusCode).toBe(502)
    expect(error.qrError.message).toContain('Não foi possível falar')
  })

  test('timeout vira 504', async () => {
    const error = await failureOf(fetchQrImage(config, {
      timeoutMs: 10,
      fetch: (_url, init) => new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(init.signal?.reason))
      })
    }))
    expect(error.statusCode).toBe(504)
    expect(error.qrError.code).toBe('timeout')
  })
})
