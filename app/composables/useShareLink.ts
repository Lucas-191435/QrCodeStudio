/**
 * Como terminou o compartilhar: enviado pelo menu do aparelho, copiado, menu fechado sem enviar,
 * ou `manual`, quando o navegador não deixa copiar e a pessoa copia o link à mão.
 */
export type ShareOutcome = 'shared' | 'copied' | 'dismissed' | 'manual'

/** O que o navegador oferece. `share` e `writeText` não existem em HTTP fora do localhost. */
export interface ShareBrowser {
  /** O dedo é o ponteiro principal: celular ou tablet. */
  touch: boolean
  share?: (data: { url: string }) => Promise<void>
  writeText?: (text: string) => Promise<void>
}

function currentBrowser(): ShareBrowser {
  // Os tipos do TypeScript dão estas APIs como sempre presentes.
  const { share, clipboard } = navigator as Partial<Navigator>
  return {
    touch: window.matchMedia('(pointer: coarse)').matches,
    share: share?.bind(navigator),
    writeText: clipboard?.writeText.bind(clipboard)
  }
}

/** AbortError: a pessoa fechou o menu. InvalidStateError: tocou de novo com ele já aberto. */
function isDismissal(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'AbortError' || error.name === 'InvalidStateError')
}

/**
 * Entrega um link: pelo menu do aparelho, em telas de toque, ou copiando.
 * Chame direto do clique, sem `await` antes: os navegadores exigem um gesto da pessoa.
 */
export function useShareLink(getBrowser: () => ShareBrowser = currentBrowser) {
  async function share(url: string): Promise<ShareOutcome> {
    const browser = getBrowser()
    if (browser.touch && browser.share) {
      try {
        await browser.share({ url })
        return 'shared'
      }
      catch (error) {
        if (isDismissal(error)) return 'dismissed'
        // Menu indisponível: tenta copiar.
      }
    }
    if (!browser.writeText) return 'manual'
    try {
      await browser.writeText(url)
      return 'copied'
    }
    catch {
      return 'manual'
    }
  }

  return { share }
}
