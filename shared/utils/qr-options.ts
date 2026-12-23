import type {
  HexColor,
  QrConfig,
  QrConfigInput,
  QrConfigValidation,
  QrError,
  QrFieldErrors,
  QrFormat
} from '../types/qr'

// Limites conforme https://goqr.me/api/doc/create-qr-code/. A API troca valores
// inválidos pelo padrão sem avisar, então a validação precisa ser nossa.

export const QR_FORMATS = ['png', 'jpeg', 'svg'] as const satisfies readonly QrFormat[]

/** Lado em px. O máximo de 1000 vale para formatos raster; usamos o mesmo para todos. */
export const QR_SIZE = { min: 10, max: 1000 } as const

/**
 * Limite do Conteúdo em bytes UTF-8. A capacidade do QR Code é em bytes: acentos ocupam 2
 * e emojis 4. Medido na API: até 2938 bytes ASCII ela gera o QR; acima, responde 200 com
 * uma imagem "ERROR". 2900 deixa uma folga.
 */
export const QR_DATA_MAX_BYTES = 2900

const utf8 = new TextEncoder()

export function utf8ByteLength(text: string): number {
  return utf8.encode(text).length
}

/** Lado das miniaturas do histórico, independente do Tamanho do item. */
export const QR_THUMBNAIL_SIZE = 96

export const DEFAULT_QR_CONFIG: Readonly<QrConfig> = {
  data: '',
  size: 300,
  color: '#000000',
  bgColor: '#ffffff',
  format: 'png'
}

const HEX_COLOR = /^#?([0-9a-f]{6})$/i

/** Aceita `#rrggbb` ou `rrggbb`, em qualquer caixa; devolve `#rrggbb` minúsculo. */
export function normalizeHexColor(value: unknown): HexColor | null {
  if (typeof value !== 'string') return null
  const match = HEX_COLOR.exec(value.trim())
  return match ? `#${match[1]!.toLowerCase()}` : null
}

function parseSize(value: unknown): number | null {
  const size = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  if (typeof size !== 'number' || !Number.isInteger(size)) return null
  return size >= QR_SIZE.min && size <= QR_SIZE.max ? size : null
}

function isQrFormat(value: unknown): value is QrFormat {
  return QR_FORMATS.some(format => format === value)
}

/**
 * Valida e normaliza uma Configuração vinda do formulário ou da query do proxy.
 * Devolve todos os erros de uma vez, um por campo.
 */
export function validateQrConfig(input: QrConfigInput): QrConfigValidation {
  const errors: QrFieldErrors = {}

  const data = typeof input.data === 'string' ? input.data : ''
  if (data.trim() === '') {
    errors.data = 'Digite um texto ou URL para gerar o QR Code.'
  }
  else if (utf8ByteLength(data) > QR_DATA_MAX_BYTES) {
    errors.data = 'O conteúdo é longo demais para caber num QR Code. Encurte o texto (acentos e emojis ocupam mais espaço).'
  }

  const size = parseSize(input.size)
  if (size === null) {
    errors.size = `O tamanho deve ser um número inteiro entre ${QR_SIZE.min} e ${QR_SIZE.max} px.`
  }

  const color = normalizeHexColor(input.color)
  if (color === null) {
    errors.color = 'Escolha uma cor válida para o QR.'
  }

  const bgColor = normalizeHexColor(input.bgColor)
  if (bgColor === null) {
    errors.bgColor = 'Escolha uma cor de fundo válida.'
  }
  else if (bgColor === color) {
    errors.bgColor = 'A cor do QR e a cor de fundo precisam ser diferentes.'
  }

  const format = input.format
  if (!isQrFormat(format)) {
    errors.format = 'Escolha um formato: PNG, JPEG ou SVG.'
  }

  // As checagens depois do `||` repetem as de cima só para o TypeScript estreitar os tipos.
  if (Object.keys(errors).length > 0 || size === null || color === null || bgColor === null || !isQrFormat(format)) {
    return { ok: false, errors }
  }

  return { ok: true, config: { data, size, color, bgColor, format } }
}

/** Resume os erros de campo num único QrError (o do primeiro campo com erro). */
export function toInvalidConfigError(errors: QrFieldErrors): QrError {
  const [field, message] = Object.entries(errors)[0] ?? []
  return {
    code: 'invalid-config',
    message: message ?? 'A configuração do QR Code é inválida.',
    ...(field ? { field: field as keyof QrFieldErrors } : {})
  }
}
