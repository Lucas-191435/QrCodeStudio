import type { QrConfig } from '../types/qr'
import { QR_THUMBNAIL_SIZE } from './qr-options'

export const GOQR_BASE_URL = 'https://api.qrserver.com/v1/create-qr-code/'

export const QR_PROXY_PATH = '/api/qr'

/**
 * Monta a query com encodeURIComponent, e não com URLSearchParams: este codifica
 * espaço como `+`, e o `+` é um caractere válido de Conteúdo.
 */
function toQueryString(params: Record<string, string | number>): string {
  return Object.entries(params)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&')
}

/** URL do goQR.me para uma Configuração já validada. */
export function buildGoQrUrl(config: QrConfig, baseUrl: string = GOQR_BASE_URL): string {
  const query = toQueryString({
    data: config.data,
    size: `${config.size}x${config.size}`,
    color: config.color.replace('#', ''),
    bgcolor: config.bgColor.replace('#', ''),
    format: config.format
  })
  return `${baseUrl}?${query}`
}

/** URL do proxy da app (`/api/qr`); as chaves são as da Configuração. */
export function buildProxyUrl(config: QrConfig): string {
  const query = toQueryString({
    data: config.data,
    size: config.size,
    color: config.color,
    bgColor: config.bgColor,
    format: config.format
  })
  return `${QR_PROXY_PATH}?${query}`
}

/** URL da miniatura do histórico: mesma Configuração, em tamanho fixo pequeno e PNG. */
export function buildThumbnailUrl(config: QrConfig): string {
  return buildProxyUrl({ ...config, size: QR_THUMBNAIL_SIZE, format: 'png' })
}
