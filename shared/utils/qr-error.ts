import type { QrError, QrErrorCode } from '../types/qr'

const CODES: readonly QrErrorCode[] = ['invalid-config', 'network', 'upstream', 'timeout', 'rate-limited']

/** Confere se um valor desconhecido (ex.: o `data` de uma resposta de erro do proxy) é um QrError. */
export function isQrError(value: unknown): value is QrError {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return CODES.includes(candidate.code as QrErrorCode)
    && typeof candidate.message === 'string'
    && (candidate.retryAfterSeconds === undefined || (typeof candidate.retryAfterSeconds === 'number' && Number.isFinite(candidate.retryAfterSeconds)))
}

/**
 * Erro de limite de requisições, com a espera na mensagem. O servidor e o navegador usam a mesma,
 * para o texto não depender de quem respondeu (o proxy, ou um 429 sem corpo de um proxy na frente).
 */
export function rateLimitedError(retryAfterSeconds?: number): QrError {
  const wait = retryAfterSeconds === undefined
    ? 'Espere um pouco'
    : `Espere ${retryAfterSeconds} ${retryAfterSeconds === 1 ? 'segundo' : 'segundos'}`
  return {
    code: 'rate-limited',
    message: `Muitas tentativas em pouco tempo. ${wait} e tente de novo.`,
    ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds })
  }
}
