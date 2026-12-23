<script setup lang="ts">
import { CONTENT_CODECS, summaryText } from '#shared/utils/content'
import type { QrError, QrErrorCode } from '#shared/types/qr'
import type { GeneratedQr, QrGenerationStatus } from '~/composables/useQrGenerator'
import type { IconName } from '~/utils/icon'

const props = defineProps<{
  status: QrGenerationStatus
  image: GeneratedQr | null
  error: QrError | null
}>()
defineEmits<{ retry: [], download: [] }>()

const ERROR_VIEW: Record<QrErrorCode, { title: string, icon: IconName }> = {
  'network': { title: 'Sem conexão', icon: 'wifi-off' },
  'timeout': { title: 'Demorou demais', icon: 'clock' },
  'upstream': { title: 'O serviço falhou', icon: 'cloud' },
  'invalid-config': { title: 'Confira os campos', icon: 'alert' },
  'rate-limited': { title: 'Muitas tentativas', icon: 'clock' }
}

const errorView = computed(() => (props.error ? ERROR_VIEW[props.error.code] : null))
/** Repetir só adianta se o problema não for da Configuração. */
const canRetry = computed(() => props.error !== null && props.error.code !== 'invalid-config')
/** O Resumo, e não o Conteúdo: um Wi-Fi mostraria a senha. */
const summary = computed(() => (props.image ? summaryText(props.image.content) : ''))
const formatLabel = computed(() => FORMAT_OPTIONS.find(option => option.value === props.image?.config.format)?.label ?? '')
</script>

<template>
  <section
    class="card"
    aria-labelledby="highlight-title"
  >
    <div class="card-head">
      <span
        class="step"
        aria-hidden="true"
      >2</span>
      <h2
        id="highlight-title"
        class="card-title"
      >
        Destaque
      </h2>
      <div class="ml-auto flex items-center gap-2">
        <span
          v-if="status === 'success'"
          class="pill pill-ok"
        ><AppIcon
          name="check"
          class="size-3.75"
        />Pronto</span>
        <span
          v-else-if="status === 'error'"
          class="pill pill-err"
        ><AppIcon
          name="alert"
          class="size-3.75"
        />Falhou</span>
      </div>
    </div>

    <div
      class="relative mx-5 mt-4 grid min-h-85 place-items-center overflow-hidden rounded-xl border border-line bg-dots p-7 max-sm:mx-4 max-sm:p-4.5 lg:min-h-105"
      aria-live="polite"
      :aria-busy="status === 'loading'"
    >
      <div
        v-if="status === 'loading'"
        class="flex max-w-85 animate-fade-in flex-col items-center gap-2.5 text-center"
      >
        <div
          class="aspect-square w-[min(320px,62vw)] animate-shimmer rounded-2xl bg-shimmer shadow-soft"
          aria-hidden="true"
        />
        <p class="text-sm text-ink-2">
          Gerando seu QR Code…
        </p>
      </div>

      <div
        v-else-if="status === 'error' && error && errorView"
        class="flex max-w-85 animate-fade-in flex-col items-center gap-2.5 text-center"
      >
        <div class="grid size-16 place-items-center rounded-card border border-transparent bg-err-soft text-err">
          <AppIcon
            :name="errorView.icon"
            class="size-7.5 stroke-[1.5]"
          />
        </div>
        <h3 class="text-xl font-bold text-navy">
          {{ errorView.title }}
        </h3>
        <p class="text-sm text-ink-2">
          {{ error.message }}
        </p>
        <button
          v-if="canRetry"
          class="btn btn-secondary btn-sm"
          type="button"
          @click="$emit('retry')"
        >
          <AppIcon name="retry" />Tentar de novo
        </button>
      </div>

      <div
        v-else-if="status === 'success' && image"
        :key="image.url"
        class="grid animate-pop place-items-center rounded-2xl bg-white p-4 shadow-raised"
      >
        <img
          :src="image.url"
          :alt="`QR Code de: ${summary}`"
          class="block aspect-square h-auto w-[min(320px,62vw)]"
          :class="image.config.format === 'svg' ? '' : '[image-rendering:pixelated]'"
        >
      </div>

      <div
        v-else
        class="flex max-w-85 animate-fade-in flex-col items-center gap-2.5 text-center"
      >
        <div class="grid size-16 place-items-center rounded-card border border-line bg-surface text-ink-3 shadow-soft">
          <AppIcon
            name="qr"
            class="size-7.5 stroke-[1.5]"
          />
        </div>
        <h3 class="text-xl font-bold text-navy">
          Seu QR Code aparece aqui
        </h3>
        <p class="text-sm text-ink-2">
          Preencha o conteúdo, ajuste as opções e clique em <strong>Gerar QR Code</strong>.
        </p>
      </div>
    </div>

    <div
      v-if="status === 'success' && image"
      class="flex flex-col gap-3.5 px-5 pt-4 pb-5 max-sm:px-4 max-sm:pt-3.5 max-sm:pb-4"
    >
      <p class="line-clamp-2 text-sm [overflow-wrap:anywhere] text-ink-2">
        <strong class="text-ink">Conteúdo:</strong> {{ summary }}
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <span class="pill"><AppIcon
          :name="CONTENT_ICONS[image.content.type]"
          class="size-3.75"
        />{{ CONTENT_CODECS[image.content.type].label }}</span>
        <span class="pill pill-navy">{{ image.config.size }} × {{ image.config.size }} px</span>
        <span class="pill">{{ formatLabel }}</span>
        <span
          v-for="swatch in [image.config.color, image.config.bgColor]"
          :key="swatch"
          class="pill"
        ><i
          class="size-2.5 rounded-full border border-black/18"
          :style="{ background: swatch }"
        />{{ swatch.toUpperCase() }}</span>
        <span class="flex-1" />
        <button
          class="btn btn-primary max-sm:basis-full"
          type="button"
          @click="$emit('download')"
        >
          <AppIcon name="download" />Baixar {{ formatLabel }}
        </button>
      </div>
    </div>
    <div
      v-else
      class="h-5"
    />
  </section>
</template>
