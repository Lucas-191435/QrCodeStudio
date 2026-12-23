import type { Content } from '#shared/types/content'
import type { QrConfig, QrError } from '#shared/types/qr'
import type { DisplayKind } from '~/utils/draft'

export type QrGenerationStatus = 'idle' | 'loading' | 'success' | 'error'

/** Como terminou uma chamada, e de onde ela vinha. null quando uma chamada mais nova a substituiu. */
export type QrGenerationOutcome = { ok: boolean, kind: DisplayKind } | null

/** QR Code obtido: a Configuração, de onde veio o Conteúdo e a URL local (object URL) da imagem. */
export interface GeneratedQr {
  config: QrConfig
  /** Só para mostrar o Resumo: a imagem depende apenas da Configuração. */
  content: Content
  url: string
}

/**
 * Estado da Geração e do Destaque. Uma instância por página. Não grava no histórico:
 * quem grava é o "Salvar" da página.
 * - `generate`: Geração a partir do formulário. O resultado é um Rascunho até ser salvo.
 * - `show`: reexibe uma Configuração já salva (ex.: item do histórico).
 * Só a última requisição vale: respostas atrasadas de cliques anteriores são descartadas.
 */
export function useQrGenerator() {
  const status = ref<QrGenerationStatus>('idle')
  const image = shallowRef<GeneratedQr | null>(null)
  const error = shallowRef<QrError | null>(null)

  /** Última chamada, para o "Tentar de novo" repetir a mesma coisa. */
  let last: { config: QrConfig, content: Content, kind: DisplayKind } | null = null
  let requestId = 0
  /** De onde vem a chamada em andamento; null sem chamada em andamento. */
  const activeKind = ref<DisplayKind | null>(null)
  /** De onde veio o que o Destaque mostra com sucesso; null se não mostra nada. */
  const shownKind = ref<DisplayKind | null>(null)
  /** Uma Geração está em andamento. Só reexibir não conta: o formulário continua livre. */
  const generating = computed(() => status.value === 'loading' && activeKind.value === 'generate')

  function setImage(next: GeneratedQr | null): void {
    if (image.value) URL.revokeObjectURL(image.value.url)
    image.value = next
  }

  /** Busca e exibe a Configuração. */
  async function load(config: QrConfig, content: Content, kind: DisplayKind): Promise<QrGenerationOutcome> {
    const current = ++requestId
    last = { config, content, kind }
    activeKind.value = kind
    shownKind.value = null
    status.value = 'loading'
    error.value = null

    try {
      const blob = await fetchQrBlob(config)
      if (current !== requestId) return null
      setImage({ config, content, url: URL.createObjectURL(blob) })
      status.value = 'success'
      shownKind.value = kind
      activeKind.value = null
      return { ok: true, kind }
    }
    catch (caught) {
      if (current !== requestId) return null
      setImage(null)
      error.value = toQrError(caught)
      status.value = 'error'
      activeKind.value = null
      return { ok: false, kind }
    }
  }

  const generate = (config: QrConfig, content: Content): Promise<QrGenerationOutcome> => load(config, content, 'generate')
  const show = (config: QrConfig, content: Content): Promise<QrGenerationOutcome> => load(config, content, 'show')
  const retry = (): Promise<QrGenerationOutcome> => (last ? load(last.config, last.content, last.kind) : Promise.resolve(null))

  onScopeDispose(() => setImage(null))

  return {
    status: readonly(status),
    image: readonly(image),
    error: readonly(error),
    shownKind: readonly(shownKind),
    generating,
    generate,
    show,
    retry
  }
}
