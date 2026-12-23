import type { QrConfig } from '../types/qr'
import { toRecord } from './content/record'
import { validateQrConfig } from './qr-options'

/** Rota da Página do link. */
export const SHARE_PATH = '/qr'

/** Tamanho máximo do link inteiro. Conservador: alguns apps cortam ou recusam endereços longos. */
export const SHARE_LINK_MAX_LENGTH = 2000

const VERSION = '1'

/**
 * Base64url do texto em UTF-8. É codificação, não proteção: qualquer pessoa decodifica.
 * O motivo é o roteador, que reescreve o fragmento ao abrir a página: um `%26` viraria `&`.
 * As letras, os números, o `-` e o `_` do base64url passam intactos.
 */
function encode(text: string): string {
  const binary = Array.from(new TextEncoder().encode(text), byte => String.fromCharCode(byte)).join('')
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

/** O inverso de `encode`. Lança erro se o texto não for base64url de um UTF-8 válido. */
function decode(encoded: string): string {
  const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'))
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, char => char.charCodeAt(0)))
}

/**
 * O Link do QR Code: leva a Configuração inteira depois do `#`, que o navegador não envia ao servidor.
 * `origin` é o endereço da app no navegador (`window.location.origin`).
 */
export function buildShareLink({ data, size, color, bgColor, format }: QrConfig, origin: string): string {
  return `${origin}${SHARE_PATH}#${VERSION}.${encode(JSON.stringify({ data, size, color, bgColor, format }))}`
}

/** Início dos códigos prontos de Wi-Fi, contato e autenticação em duas etapas. */
const SENSITIVE_START = /^(?:WIFI:|BEGIN:VCARD|MECARD:|otpauth:)/i

/**
 * O Conteúdo é um código pronto de Wi-Fi, contato, Pix ou autenticação em duas etapas. Olha o Conteúdo,
 * e não o tipo, para valer também para um código colado em Texto e para um link montado à mão.
 * Não reconhece uma senha digitada como texto comum.
 */
export function isSensitiveContent(data: string): boolean {
  const text = data.trimStart()
  return SENSITIVE_START.test(text) || (text.startsWith('000201') && /br\.gov\.bcb\.pix/i.test(text))
}

/** Por que não dá para compartilhar a Configuração por link, ou null se dá. */
export function shareBlock(config: QrConfig, origin: string): string | null {
  if (isSensitiveContent(config.data)) return 'Para enviar este QR Code, baixe a imagem.'
  if (buildShareLink(config, origin).length > SHARE_LINK_MAX_LENGTH) {
    return 'O conteúdo é longo demais para um link. Baixe a imagem para enviar.'
  }
  return null
}

/** Por que um link não abre: sem dados, estragado, de uma versão desconhecida ou com Conteúdo sensível. */
export type ShareLinkFailure = 'missing' | 'invalid' | 'version' | 'sensitive'

export type ShareLinkResult =
  | { ok: true, config: QrConfig }
  | { ok: false, reason: ShareLinkFailure }

/** Lê a versão 1. Precisa continuar aqui mesmo se surgir outra: links já enviados dependem dela. */
function readV1(encoded: string): QrConfig | null {
  if (!/^[\w-]+$/.test(encoded)) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(decode(encoded))
  }
  catch {
    return null
  }
  const validation = validateQrConfig(toRecord(parsed) ?? {})
  // Meio emoji (só num link montado à mão) faria a chamada ao proxy falhar como se fosse a rede.
  return validation.ok && validation.config.data.isWellFormed() ? validation.config : null
}

/**
 * Lê o fragmento de um link, sem nunca lançar erro. `hash` é o valor cru de `window.location.hash`:
 * o `route.hash` vem decodificado.
 */
export function parseShareHash(hash: string): ShareLinkResult {
  if (hash === '' || hash === '#') return { ok: false, reason: 'missing' }
  const [, version, encoded = ''] = /^#(\d+)\.(.*)$/s.exec(hash) ?? []
  if (version === undefined) return { ok: false, reason: 'invalid' }
  if (version !== VERSION) return { ok: false, reason: 'version' }

  const config = readV1(encoded)
  if (!config) return { ok: false, reason: 'invalid' }
  return isSensitiveContent(config.data) ? { ok: false, reason: 'sensitive' } : { ok: true, config }
}

/**
 * Caracteres que não aparecem ou mudam a direção do texto, e podem disfarçar um endereço.
 * Ficam de fora a tabulação, a quebra de linha e o U+200D, que junta emojis compostos.
 */
const HIDDEN = /(?![\t\n])[\p{Cc}\p{Bidi_Control}\u200B\u2060-\u2064\uFEFF]/gu

/** O Conteúdo de um link para exibir: o que é invisível vira `�`. O QR Code não muda. */
export function visibleText(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(HIDDEN, '\uFFFD')
}
