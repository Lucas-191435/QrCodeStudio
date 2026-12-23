import { describe, expect, test } from 'bun:test'
import type { Content } from '../../../shared/types/content'
import { buildContent, readContent, summaryText } from '../../../shared/utils/content'

const INVALID = 'Cole o link de um app da App Store ou do Google Play. Para outros links, use o tipo URL.'
const build = (url: string) => buildContent('app-store', { url })

describe('links aceitos, sem reescrever', () => {
  test.each([
    'https://apps.apple.com/br/app/nome-do-app/id123456789',
    'https://apps.apple.com/app/id123456789',
    'https://apps.apple.com/br/app/caf%C3%A9/id123456789?l=pt&mt=8',
    'https://play.google.com/store/apps/details?id=com.exemplo.app',
    'https://play.google.com/store/apps/details?hl=pt_BR&id=com.exemplo.app_2&referrer=x'
  ])('%s', (url) => {
    expect(build(url)).toEqual({ ok: true, data: url })
  })

  test('sem protocolo, ganha https://', () => {
    expect(build(' apps.apple.com/app/id1 ')).toEqual({ ok: true, data: 'https://apps.apple.com/app/id1' })
  })
})

describe('links recusados', () => {
  test('vazio', () => {
    expect(build(' ')).toEqual({ ok: false, errors: { url: 'Cole o link do app.' } })
  })

  test.each([
    'https://apps.apple.com.exemplo.com/app/id1',
    'https://exemplo.com/?u=https://apps.apple.com/app/id1',
    'https://exemplo.com/apps.apple.com/app/id1',
    'https://apps.apple.com@exemplo.com/app/id1',
    'https://apps.apple.com/br/developer/nome/id123',
    'https://apps.apple.com/br/app/nome-do-app',
    'http://apps.apple.com/app/id1',
    'https://play.google.com/store/apps/details',
    'https://play.google.com/store/apps/details?id=app',
    'https://play.google.com/store/apps/details?id=com.1exemplo',
    'https://play.google.com/store/apps/dev?id=com.exemplo.app',
    'https://supranet.com.br',
    'id123456789'
  ])('%s', (url) => {
    expect(build(url)).toEqual({ ok: false, errors: { url: INVALID } })
  })
})

describe('histórico e Resumo', () => {
  const content: Content = { type: 'app-store', fields: { url: 'apps.apple.com/br/app/nome/id123456789' } }

  test('o link volta como foi digitado', () => {
    expect(readContent(content, 'https://apps.apple.com/br/app/nome/id123456789')).toEqual(content)
  })

  test('mostra a loja e o app, sem repetir o nome do tipo', () => {
    expect(summaryText(content)).toBe('App Store: id123456789')
    expect(summaryText({ type: 'app-store', fields: { url: 'https://play.google.com/store/apps/details?id=com.exemplo.app' } }))
      .toBe('Google Play: com.exemplo.app')
  })
})
