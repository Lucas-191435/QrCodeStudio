import type { QrError, QrErrorCode } from '../types/qr'

const CODES: readonly QrErrorCode[] = ['invalid-config', 'network', 'upstream', 'timeout']

/** Confere se um valor desconhecido (ex.: o `data` de uma resposta de erro do proxy) é um QrError. */
export function isQrError(value: unknown): value is QrError {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return CODES.includes(candidate.code as QrErrorCode) && typeof candidate.message === 'string'
}
