import type { QrConfig, QrError } from '#shared/types/qr'

export type QrGenerationStatus = 'idle' | 'loading' | 'success' | 'error'

/**
 * Como terminou uma chamada: `ok` e se ela gravava no histórico (`saved`, Geração nova)
 * ou só reexibia. null quando uma chamada mais nova a substituiu.
 */
export type QrGenerationOutcome = { ok: boolean, saved: boolean } | null

/** QR Code obtido: a Configuração e a URL local (object URL) da imagem. */
export interface GeneratedQr {
  config: QrConfig
  url: string
}

/**
 * Estado da Geração e do Destaque. Uma instância por página.
 * - `generate`: Geração nova a partir do formulário. Deu certo, grava no histórico.
 * - `show`: reexibe uma Configuração já gerada (ex.: item do histórico), sem gravar.
 * Só a última requisição vale: respostas atrasadas de cliques anteriores são descartadas.
 */
export function useQrGenerator() {
  const history = useHistoryStore()
  const status = ref<QrGenerationStatus>('idle')
  const image = shallowRef<GeneratedQr | null>(null)
  const error = shallowRef<QrError | null>(null)

  /** Última chamada, para o "Tentar de novo" repetir a mesma coisa (inclusive gravar ou não). */
  let last: { config: QrConfig, save: boolean } | null = null
  let requestId = 0

  function setImage(next: GeneratedQr | null): void {
    if (image.value) URL.revokeObjectURL(image.value.url)
    image.value = next
  }

  /**
   * Busca e exibe a Configuração; com `save`, grava no histórico ao dar certo.
   */
  async function load(config: QrConfig, save: boolean): Promise<QrGenerationOutcome> {
    const current = ++requestId
    last = { config, save }
    status.value = 'loading'
    error.value = null

    try {
      const blob = await fetchQrBlob(config)
      if (current !== requestId) return null
      setImage({ config, url: URL.createObjectURL(blob) })
      status.value = 'success'
      if (save) await history.add(config)
      return { ok: true, saved: save }
    }
    catch (caught) {
      if (current !== requestId) return null
      setImage(null)
      error.value = toQrError(caught)
      status.value = 'error'
      return { ok: false, saved: save }
    }
  }

  const generate = (config: QrConfig): Promise<QrGenerationOutcome> => load(config, true)
  const show = (config: QrConfig): Promise<QrGenerationOutcome> => load(config, false)
  const retry = (): Promise<QrGenerationOutcome> => (last ? load(last.config, last.save) : Promise.resolve(null))

  onScopeDispose(() => setImage(null))

  return {
    status: readonly(status),
    image: readonly(image),
    error: readonly(error),
    generate,
    show,
    retry
  }
}
