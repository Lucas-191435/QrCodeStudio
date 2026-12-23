/** Formatos de imagem oferecidos ao usuário (subconjunto dos que o goQR.me aceita). */
export type QrFormat = 'png' | 'jpeg' | 'svg'

/** Cor no formato `#rrggbb`, o mesmo valor do `<input type="color">`. */
export type HexColor = `#${string}`

/** Configuração: tudo o que determina um QR Code. A mesma Configuração gera sempre o mesmo QR Code. */
export interface QrConfig {
  /** Conteúdo codificado no QR Code (texto ou URL). */
  data: string
  /** Lado do QR Code em pixels; o QR Code é sempre quadrado. */
  size: number
  /** Cor do QR (módulos escuros). */
  color: HexColor
  /** Cor de fundo. */
  bgColor: HexColor
  format: QrFormat
}

export type QrConfigField = keyof QrConfig

/** Configuração ainda não validada, como chega do formulário ou da query do proxy. */
export type QrConfigInput = { [K in QrConfigField]?: unknown }

export type QrFieldErrors = Partial<Record<QrConfigField, string>>

export type QrConfigValidation =
  | { ok: true, config: QrConfig }
  | { ok: false, errors: QrFieldErrors }

export type QrErrorCode = 'invalid-config' | 'network' | 'upstream' | 'timeout' | 'rate-limited'

/** Falha de uma Geração, com mensagem pronta para exibir ao usuário. */
export interface QrError {
  code: QrErrorCode
  message: string
  /** Campo responsável, quando o erro é de um campo da Configuração. */
  field?: QrConfigField
  /** No 'rate-limited': segundos até poder tentar de novo. */
  retryAfterSeconds?: number
}
