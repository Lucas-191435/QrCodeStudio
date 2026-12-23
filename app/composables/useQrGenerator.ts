import type { QrConfig, QrError } from '#shared/types/qr'

export type QrGenerationStatus = 'idle' | 'loading' | 'success' | 'error'

/** O que a chamada faz com o histórico quando dá certo. */
export type HistoryWrite =
  | { kind: 'none' } // só reexibe (clique no histórico, abrir a Edição)
  | { kind: 'add' } // Geração nova: grava um item
  | { kind: 'preview' } // Geração durante a Edição: mostra sem gravar; quem grava é o "Salvar alterações"

/** Como terminou uma chamada, e o que ela gravava. null quando uma chamada mais nova a substituiu. */
export type QrGenerationOutcome = { ok: boolean, write: HistoryWrite } | null

/** QR Code obtido: a Configuração e a URL local (object URL) da imagem. */
export interface GeneratedQr {
  config: QrConfig
  url: string
}

/**
 * Estado da Geração e do Destaque. Uma instância por página.
 * - `generate`: Geração a partir do formulário. Deu certo, grava um item novo no histórico.
 * - `preview`: Geração durante a Edição. Mostra no Destaque sem gravar.
 * - `show`: reexibe uma Configuração já gerada (ex.: item do histórico), sem gravar.
 * Só a última requisição vale: respostas atrasadas de cliques anteriores são descartadas.
 */
export function useQrGenerator() {
  const history = useHistoryStore()
  const status = ref<QrGenerationStatus>('idle')
  const image = shallowRef<GeneratedQr | null>(null)
  const error = shallowRef<QrError | null>(null)

  /** Última chamada, para o "Tentar de novo" repetir a mesma coisa (inclusive o que gravar). */
  let last: { config: QrConfig, write: HistoryWrite } | null = null
  let requestId = 0
  /** O que a chamada em andamento vai gravar; null sem chamada em andamento. */
  const activeWrite = ref<HistoryWrite['kind'] | null>(null)
  /** Uma Geração (nova ou prévia) está em andamento. Só reexibir não conta: o formulário continua livre. */
  const generating = computed(() => status.value === 'loading' && activeWrite.value !== 'none')

  function setImage(next: GeneratedQr | null): void {
    if (image.value) URL.revokeObjectURL(image.value.url)
    image.value = next
  }

  /** Busca e exibe a Configuração; ao dar certo, faz no histórico o que `write` pede. */
  async function load(config: QrConfig, write: HistoryWrite): Promise<QrGenerationOutcome> {
    const current = ++requestId
    last = { config, write }
    activeWrite.value = write.kind
    status.value = 'loading'
    error.value = null

    try {
      const blob = await fetchQrBlob(config)
      if (current !== requestId) return null
      setImage({ config, url: URL.createObjectURL(blob) })
      status.value = 'success'
      activeWrite.value = null
      if (write.kind === 'add') await history.add(config)
      return { ok: true, write }
    }
    catch (caught) {
      if (current !== requestId) return null
      setImage(null)
      error.value = toQrError(caught)
      status.value = 'error'
      activeWrite.value = null
      return { ok: false, write }
    }
  }

  const generate = (config: QrConfig): Promise<QrGenerationOutcome> => load(config, { kind: 'add' })
  const preview = (config: QrConfig): Promise<QrGenerationOutcome> => load(config, { kind: 'preview' })
  const show = (config: QrConfig): Promise<QrGenerationOutcome> => load(config, { kind: 'none' })
  const retry = (): Promise<QrGenerationOutcome> => (last ? load(last.config, last.write) : Promise.resolve(null))

  onScopeDispose(() => setImage(null))

  return {
    status: readonly(status),
    image: readonly(image),
    error: readonly(error),
    generating,
    generate,
    preview,
    show,
    retry
  }
}
