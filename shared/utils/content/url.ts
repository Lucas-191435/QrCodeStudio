import type { ContentCodec, UrlFields } from '../../types/content'
import { toRecord } from './record'

export const URL_ERROR = 'Digite uma URL válida, começando com http:// ou https://. Exemplo: https://supranet.com.br.'

const PROTOCOL = /^[a-z][a-z\d+.-]*:\/\//i
const DOMAIN = /^([^.]+\.)+[^.]{2,}$/

/**
 * Valida uma URL http ou https e devolve o que foi digitado, com `https://` se faltar o protocolo.
 * null se for inválida. Não confere se o endereço existe.
 * O `new URL()` sozinho aceita demais ("123" vira 0.0.0.123), daí as regras extras. E o `href` dele
 * não é usado porque reescreveria o endereço (acentos, barra no fim).
 */
export function normalizeUrl(raw: string): string | null {
  const text = raw.trim()
  if (text === '' || /\s/.test(text)) return null
  const full = PROTOCOL.test(text) ? text : `https://${text}`

  let url: URL
  try {
    url = new URL(full)
  }
  catch {
    return null
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  // Usuário ou senha antes do domínio. Também pega e-mails e "mailto:a@b.com".
  const authority = full.replace(PROTOCOL, '').split(/[/?#\\]/, 1)[0]!
  if (authority.includes('@')) return null

  const host = url.hostname
  // IPv4: só vale se foi digitado por inteiro.
  if (/^[\d.]+$/.test(host)) return authority.split(':', 1)[0] === host ? full : null
  const isIpv6 = host.startsWith('[')
  return host === 'localhost' || isIpv6 || DOMAIN.test(host) ? full : null
}

export const urlCodec: ContentCodec<UrlFields> = {
  label: 'URL',
  empty: () => ({ url: '' }),
  build({ url }) {
    if (url.trim() === '') return { ok: false, errors: { url: 'Preencha a URL.' } }
    const data = normalizeUrl(url)
    return data === null ? { ok: false, errors: { url: URL_ERROR } } : { ok: true, data }
  },
  read(value) {
    const url = toRecord(value)?.url
    return typeof url === 'string' ? { url } : null
  },
  summarize: ({ url }) => normalizeUrl(url) ?? url
}
