import { describe, expect, test } from 'bun:test'
import { type ShareBrowser, useShareLink } from '../../app/composables/useShareLink'

const URL_TO_SHARE = 'http://localhost:3000/qr#1.abc'

const fail = (name: string) => async () => {
  throw new DOMException('x', name)
}

/** Navegador falso que anota o que foi chamado. */
function setup(browser: ShareBrowser) {
  const calls: string[] = []
  const { share, writeText } = browser
  const { share: run } = useShareLink(() => ({
    touch: browser.touch,
    share: share && (async (data) => {
      calls.push(`menu ${data.url}`)
      await share(data)
    }),
    writeText: writeText && (async (text) => {
      calls.push(`cópia ${text}`)
      await writeText(text)
    })
  }))
  return { calls, run: () => run(URL_TO_SHARE) }
}

const works = async () => {}

describe('useShareLink', () => {
  test('em tela de toque, abre o menu do aparelho', async () => {
    const { calls, run } = setup({ touch: true, share: works, writeText: works })
    expect(await run()).toBe('shared')
    expect(calls).toEqual([`menu ${URL_TO_SHARE}`])
  })

  test.each(['AbortError', 'InvalidStateError'])('menu fechado ou já aberto (%s): não copia', async (name) => {
    const { calls, run } = setup({ touch: true, share: fail(name), writeText: works })
    expect(await run()).toBe('dismissed')
    expect(calls).toHaveLength(1)
  })

  test('se o menu falhar, copia', async () => {
    const { run } = setup({ touch: true, share: fail('NotAllowedError'), writeText: works })
    expect(await run()).toBe('copied')
  })

  test('em tela de toque sem menu, copia', async () => {
    expect(await setup({ touch: true, writeText: works }).run()).toBe('copied')
  })

  test('no computador, copia direto, mesmo que exista menu', async () => {
    const { calls, run } = setup({ touch: false, share: works, writeText: works })
    expect(await run()).toBe('copied')
    expect(calls).toEqual([`cópia ${URL_TO_SHARE}`])
  })

  test('cópia negada ou inexistente: a pessoa copia à mão', async () => {
    expect(await setup({ touch: false, writeText: fail('NotAllowedError') }).run()).toBe('manual')
    expect(await setup({ touch: false }).run()).toBe('manual')
    expect(await setup({ touch: true }).run()).toBe('manual')
  })
})
