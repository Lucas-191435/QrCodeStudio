import type { QrConfig, QrError } from '../../shared/types/qr'
import { isQrError, rateLimitedError } from '../../shared/utils/qr-error'
import { buildProxyUrl } from '../../shared/utils/qr-url'

/** Maior que o timeout do proxy (8 s), para o 504 do servidor chegar antes do timeout do navegador. */
export const QR_CLIENT_TIMEOUT_MS = 15_000

const MESSAGES = {
  network: 'Não foi possível conectar. Verifique sua internet e tente de novo.',
  timeout: 'O serviço de QR Code demorou demais para responder. Tente de novo.',
  upstream: 'O serviço de QR Code não respondeu como esperado. Tente de novo.'
} as const

/** Falha de uma Geração vista do navegador, sempre com um QrError pronto para exibir. */
export class QrRequestError extends Error {
  constructor(readonly qrError: QrError) {
    super(qrError.message)
    this.name = 'QrRequestError'
  }
}

export interface FetchQrBlobOptions {
  timeoutMs?: number
  /** Injetável para testes. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>
}

/** Segundos do cabeçalho Retry-After, quando ele vem em segundos (e não como data). */
function retryAfter(response: Response): number | undefined {
  const value = Number(response.headers.get('retry-after'))
  return Number.isInteger(value) && value > 0 ? value : undefined
}

async function errorFromResponse(response: Response): Promise<QrError> {
  try {
    const body: unknown = await response.json()
    const data = typeof body === 'object' && body !== null ? (body as { data?: unknown }).data : undefined
    if (isQrError(data)) return data
  }
  catch {
    // Corpo que não é JSON: cai na classificação pelo status.
  }
  if (response.status === 429) return rateLimitedError(retryAfter(response))
  if (response.status === 504) return { code: 'timeout', message: MESSAGES.timeout }
  return { code: 'upstream', message: MESSAGES.upstream }
}

/** Busca a imagem de uma Configuração no proxy `/api/qr`. Lança QrRequestError em qualquer falha. */
export async function fetchQrBlob(config: QrConfig, options: FetchQrBlobOptions = {}): Promise<Blob> {
  const { timeoutMs = QR_CLIENT_TIMEOUT_MS, fetch: fetchFn = fetch } = options

  let response: Response
  try {
    response = await fetchFn(buildProxyUrl(config), { signal: AbortSignal.timeout(timeoutMs) })
  }
  catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError'
    throw new QrRequestError(timedOut
      ? { code: 'timeout', message: MESSAGES.timeout }
      : { code: 'network', message: MESSAGES.network })
  }

  if (!response.ok) throw new QrRequestError(await errorFromResponse(response))

  try {
    const blob = await response.blob()
    if (blob.size === 0 || !blob.type.startsWith('image/')) throw new Error('resposta sem imagem')
    return blob
  }
  catch {
    throw new QrRequestError({ code: 'upstream', message: MESSAGES.upstream })
  }
}

/** Converte qualquer falha em QrError, para a UI nunca exibir um erro cru. */
export function toQrError(error: unknown): QrError {
  if (error instanceof QrRequestError) return error.qrError
  return { code: 'upstream', message: MESSAGES.upstream }
}
