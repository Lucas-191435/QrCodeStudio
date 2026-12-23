<script setup lang="ts">
import type { HistoryItem } from '#shared/types/history'
import type { QrConfig } from '#shared/types/qr'
import type { QrGenerationOutcome } from '~/composables/useQrGenerator'

const form = ref<QrFormState>(toQrFormState())
const generator = useQrGenerator()
const history = useHistoryStore()
const { download } = useQrDownload()

// Depois da hidratação: o HTML do servidor vem sem o histórico, que só existe no navegador.
onMounted(() => history.load())

/** Configuração no Destaque, para o histórico marcar o item correspondente. */
const currentConfig = computed(() =>
  generator.status.value === 'success' ? generator.image.value?.config ?? null : null
)

const highlight = useTemplateRef<{ $el: HTMLElement }>('highlight')
const toast = useToast()

/**
 * Traz o Destaque para a tela quando ele não está visível: no celular ele fica abaixo do
 * formulário; no desktop, acima do histórico. Se o topo já aparece, não rola.
 */
function revealHighlight(): void {
  const el = highlight.value?.$el
  if (!el) return
  const { top } = el.getBoundingClientRect()
  if (top >= 64 && top <= window.innerHeight * 0.6) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}

/** Aviso de cada Geração, depois que ela termina. Os detalhes do erro ficam no Destaque. */
function notify(outcome: QrGenerationOutcome): void {
  if (!outcome) return
  if (!outcome.ok) toast.error('Não foi possível gerar o QR Code. Veja o motivo no Destaque.')
  else if (!outcome.saved) toast.info('Carregado do histórico.')
  else if (history.saveError) toast.error('QR Code gerado, mas não foi possível salvá-lo no histórico.')
  else toast.success('QR Code gerado e salvo no histórico.')
}

async function onSubmit(config: QrConfig): Promise<void> {
  const pending = generator.generate(config)
  revealHighlight()
  notify(await pending)
}

/** Clique no histórico: preenche o formulário e reexibe no Destaque, sem gravar de novo. */
async function onSelect(item: HistoryItem): Promise<void> {
  form.value = toQrFormState(item.config)
  const pending = generator.show(item.config)
  revealHighlight()
  notify(await pending)
}

async function onRetry(): Promise<void> {
  notify(await generator.retry())
}

function onDownload(): void {
  const image = generator.image.value
  if (image) toast.success(`Download iniciado: ${download(image)}`)
}

async function onClear(): Promise<void> {
  await history.clear()
  if (history.saveError) toast.error('Não foi possível limpar o histórico salvo neste navegador.')
  else toast.success('Histórico limpo.')
}
</script>

<template>
  <div class="flex flex-col gap-5.5">
    <div>
      <p class="mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-brand-ink uppercase before:h-0.75 before:w-5.5 before:rounded-sm before:bg-brand">
        QR Code Studio
      </p>
      <h1 class="text-3xl font-bold tracking-[-0.02em] text-balance text-navy max-sm:text-2xl">
        Seu link ou texto, <em class="text-brand-ink not-italic">pronto para escanear</em>.
      </h1>
      <p class="mt-1.5 max-w-[62ch] text-ink-2">
        Escolha o conteúdo, o tamanho, as cores e o formato. A imagem é gerada na hora pela API pública do goQR.me e fica guardada no seu histórico.
      </p>
    </div>

    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <section
        class="card"
        aria-labelledby="form-title"
      >
        <div class="card-head">
          <span
            class="step"
            aria-hidden="true"
          >1</span>
          <h2
            id="form-title"
            class="card-title"
          >
            Configuração
          </h2>
        </div>
        <QrForm
          v-model="form"
          :loading="generator.status.value === 'loading'"
          @submit="onSubmit"
        />
      </section>

      <QrHighlight
        ref="highlight"
        class="scroll-mt-20"
        :status="generator.status.value"
        :image="generator.image.value"
        :error="generator.error.value"
        @retry="onRetry"
        @download="onDownload"
      />
    </div>

    <QrHistory
      :items="history.items"
      :ready="history.ready"
      :current="currentConfig"
      :save-error="history.saveError"
      @select="onSelect"
      @clear="onClear"
    />
  </div>
</template>
