<script setup lang="ts">
import { readContent } from '#shared/utils/content'
import { parseShareHash, SHARE_PATH, type ShareLinkFailure, type ShareLinkResult, visibleText } from '#shared/utils/share-link'

/**
 * Página do link: mostra só o QR Code que o link leva. Não usa o histórico nem as Preferências,
 * e nunca redireciona para o Conteúdo.
 */
useHead({
  title: 'QR Code compartilhado · QR Code Studio',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }]
})

const generator = useQrGenerator()
const { download } = useQrDownload()
const toast = useToast()

/** O que o link atual leva; null até a leitura, porque o servidor não recebe o que vem depois do `#`. */
const link = shallowRef<ShareLinkResult | null>(null)

const REFUSED: Record<ShareLinkFailure, { title: string, message: string }> = {
  missing: { title: 'Link incompleto', message: 'Este link está incompleto ou foi alterado. Peça um novo a quem enviou.' },
  invalid: { title: 'Link incompleto', message: 'Este link está incompleto ou foi alterado. Peça um novo a quem enviou.' },
  version: { title: 'Link não reconhecido', message: 'Este link não pode ser aberto por esta versão do QR Code Studio.' },
  sensitive: { title: 'Conteúdo não permitido', message: 'Este tipo de conteúdo não pode ser aberto por link. Peça a imagem do QR Code a quem enviou.' }
}
const refused = computed(() => (link.value && !link.value.ok ? REFUSED[link.value.reason] : null))

/**
 * O gerador não cancela uma chamada em andamento. Por isso o link atual decide o que aparece:
 * com um link recusado, uma resposta atrasada do anterior não volta para a tela.
 */
const status = computed(() => {
  if (!link.value) return 'loading'
  return link.value.ok ? generator.status.value : 'idle'
})
const image = computed(() => (status.value === 'success' ? generator.image.value : null))
const formatLabel = computed(() => FORMAT_OPTIONS.find(option => option.value === image.value?.config.format)?.label ?? '')

function openLink(): void {
  // O valor cru: o `route.hash` vem decodificado.
  const result = parseShareHash(window.location.hash)
  link.value = result
  // O link não leva o Tipo de conteúdo: aqui tudo é Texto.
  if (result.ok) generator.show(result.config, readContent(undefined, result.config.data))
}

/** Outro link colado na mesma aba só troca o `#`, sem recarregar. Ao sair da página, não há o que ler. */
function onHashChange(): void {
  if (window.location.pathname.startsWith(SHARE_PATH)) openLink()
}

onMounted(() => {
  openLink()
  window.addEventListener('hashchange', onHashChange)
})
onBeforeUnmount(() => window.removeEventListener('hashchange', onHashChange))

function onDownload(): void {
  if (image.value) toast.success(`Download iniciado: ${download(image.value)}`)
}
</script>

<template>
  <section
    class="card mx-auto w-full max-w-140"
    aria-labelledby="shared-title"
  >
    <div class="card-head">
      <h1
        id="shared-title"
        class="text-xl font-bold tracking-[-0.01em] text-navy"
      >
        QR Code compartilhado
      </h1>
    </div>

    <QrStage
      :status="status"
      :image="image"
      :error="generator.error.value"
      loading-text="Abrindo o QR Code…"
      alt="QR Code compartilhado"
      @retry="generator.retry()"
    >
      <template #idle>
        <div
          v-if="refused"
          class="flex max-w-85 animate-fade-in flex-col items-center gap-2.5 text-center"
        >
          <div class="grid size-16 place-items-center rounded-card border border-transparent bg-err-soft text-err">
            <AppIcon
              name="alert"
              class="size-7.5 stroke-[1.5]"
            />
          </div>
          <h2 class="text-xl font-bold text-navy">
            {{ refused.title }}
          </h2>
          <p class="text-sm text-ink-2">
            {{ refused.message }}
          </p>
        </div>
      </template>
    </QrStage>

    <div class="flex flex-col gap-3.5 px-5 pt-4 pb-5 max-sm:px-4 max-sm:pb-4">
      <template v-if="image">
        <div class="flex flex-col gap-1.75">
          <h2
            id="shared-content"
            class="field-label"
          >
            Conteúdo deste QR Code
          </h2>
          <!-- Inteiro e com rolagem própria (focável, para rolar pelo teclado): o fim de um endereço também importa. -->
          <p
            class="max-h-42 overflow-auto rounded-xl border border-line bg-surface-2 px-3.5 py-3 font-semibold [overflow-wrap:anywhere] whitespace-pre-wrap"
            tabindex="0"
            role="group"
            aria-labelledby="shared-content"
          >{{ visibleText(image.config.data) }}</p>
        </div>
        <PrivacyNote>Confira se você conhece este conteúdo antes de escanear. Qualquer pessoa pode criar um link como este.</PrivacyNote>
      </template>
      <div class="flex flex-wrap gap-2">
        <button
          v-if="image"
          class="btn btn-primary flex-1 max-sm:basis-full"
          type="button"
          @click="onDownload"
        >
          <AppIcon name="download" />Baixar {{ formatLabel }}
        </button>
        <NuxtLink
          class="btn btn-secondary flex-1 max-sm:basis-full"
          to="/"
        >
          <AppIcon name="qr" />Criar o meu QR Code
        </NuxtLink>
      </div>
    </div>
  </section>
</template>
