import type { AppStoreFields, ContentCodec } from '../../types/content'
import { toRecord } from './record'
import { normalizeUrl } from './url'

/** /br/app/nome-do-app/id123456789. O país e o nome são opcionais. */
const APPLE_PATH = /^\/(?:[a-z]{2}\/)?app\/(?:[^/]+\/)?(id\d+)\/?$/i
/** com.exemplo.app: ao menos dois segmentos, cada um começando com letra. */
const ANDROID_PACKAGE = /^[a-z]\w*(?:\.[a-z]\w*)+$/i

/** A loja e o app de um link, ou null. O domínio é comparado por igualdade: "conter" deixaria passar imitações. */
export function parseStoreLink(link: string): { store: 'App Store' | 'Google Play', app: string } | null {
  const full = normalizeUrl(link)
  if (full === null) return null
  const url = new URL(full)
  if (url.protocol !== 'https:') return null

  if (url.host === 'apps.apple.com') {
    const app = APPLE_PATH.exec(url.pathname)?.[1]
    return app ? { store: 'App Store', app } : null
  }
  if (url.host === 'play.google.com' && url.pathname === '/store/apps/details') {
    const app = url.searchParams.get('id') ?? ''
    return ANDROID_PACKAGE.test(app) ? { store: 'Google Play', app } : null
  }
  return null
}

/** Link de um app. Pega o erro comum de colar o link errado; idioma e campanha do link ficam como estão. */
export const appStoreCodec: ContentCodec<AppStoreFields> = {
  label: 'Loja de apps',
  empty: () => ({ url: '' }),
  build({ url }) {
    if (url.trim() === '') return { ok: false, errors: { url: 'Cole o link do app.' } }
    const data = parseStoreLink(url) && normalizeUrl(url)
    return data
      ? { ok: true, data }
      : { ok: false, errors: { url: 'Cole o link de um app da App Store ou do Google Play. Para outros links, use o tipo URL.' } }
  },
  read(value) {
    const url = toRecord(value)?.url
    return typeof url === 'string' ? { url } : null
  },
  summarize({ url }) {
    const link = parseStoreLink(url)
    return link ? `${link.store}: ${link.app}` : url
  }
}
