import type { QrConfig, QrError, QrFormat } from '../../shared/types/qr'
import { buildGoQrUrl, GOQR_BASE_URL } from '../../shared/utils/qr-url'

export const GOQR_TIMEOUT_MS = 8000

const CONTENT_TYPES: Record<QrFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  svg: 'image/svg+xml'
}

export interface QrImage {
  body: Uint8Array
  contentType: string
}

/** Falha ao obter a imagem do goQR, já traduzida para o usuário e com o status HTTP do proxy. */
export class GoQrError extends Error {
  constructor(readonly qrError: QrError, readonly statusCode: number) {
    super(qrError.message)
    this.name = 'GoQrError'
  }
}

export interface FetchQrImageOptions {
  baseUrl?: string
  timeoutMs?: number
  /** Injetável para testes. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>
}

const upstream = (message: string): GoQrError => new GoQrError({ code: 'upstream', message }, 502)

const UNEXPECTED_RESPONSE = 'O serviço de QR Code não respondeu como esperado. Tente de novo.'

function isTimeout(error: unknown): boolean {
  return error instanceof Error && error.name === 'TimeoutError'
}

function pngDimensions(body: Uint8Array): { width: number, height: number } | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (body.length < 24 || signature.some((byte, i) => body[i] !== byte)) return null
  const view = new DataView(body.buffer, body.byteOffset, body.byteLength)
  return { width: view.getUint32(16), height: view.getUint32(20) }
}

/**
 * Quando não consegue gerar o QR (ex.: Conteúdo grande demais), o goQR responde 200
 * com uma imagem "ERROR" em PNG 200x200, qualquer que seja o formato pedido.
 * Por isso não basta checar o status: o tipo e, no PNG, as dimensões precisam bater.
 */
function matchesRequest(config: QrConfig, contentType: string, body: Uint8Array): boolean {
  if (body.length === 0 || contentType !== CONTENT_TYPES[config.format]) return false
  if (config.format !== 'png') return true
  const dimensions = pngDimensions(body)
  return dimensions !== null && dimensions.width === config.size && dimensions.height === config.size
}

/** Busca no goQR.me a imagem de uma Configuração já validada. Lança GoQrError em qualquer falha. */
export async function fetchQrImage(config: QrConfig, options: FetchQrImageOptions = {}): Promise<QrImage> {
  const { baseUrl = GOQR_BASE_URL, timeoutMs = GOQR_TIMEOUT_MS, fetch: fetchFn = fetch } = options

  let response: Response
  let body: Uint8Array
  try {
    response = await fetchFn(buildGoQrUrl(config, baseUrl), { signal: AbortSignal.timeout(timeoutMs) })
    body = new Uint8Array(await response.arrayBuffer())
  }
  catch (error) {
    if (isTimeout(error)) {
      throw new GoQrError({ code: 'timeout', message: 'O serviço de QR Code demorou demais para responder. Tente de novo.' }, 504)
    }
    throw upstream('Não foi possível falar com o serviço de QR Code. Tente de novo em instantes.')
  }

  if (!response.ok) throw upstream(UNEXPECTED_RESPONSE)

  const contentType = (response.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase()
  if (!matchesRequest(config, contentType, body)) throw upstream(UNEXPECTED_RESPONSE)

  return { body, contentType }
}
