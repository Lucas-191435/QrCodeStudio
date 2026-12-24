<script setup lang="ts">
import type { QrError, QrErrorCode } from '#shared/types/qr'
import type { GeneratedQr, QrGenerationStatus } from '~/composables/useQrGenerator'
import type { IconName } from '~/utils/icon'

/** A área que mostra o QR Code e os estados da Geração. O slot `idle` é o que aparece antes da primeira. */
const props = defineProps<{
  status: QrGenerationStatus
  image: GeneratedQr | null
  error: QrError | null
  loadingText: string
  /** Descrição da imagem para leitores de tela. */
  alt: string
}>()
defineEmits<{ retry: [] }>()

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
</script>

<template>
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
        {{ loadingText }}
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
        :alt="alt"
        class="block aspect-square h-auto w-[min(320px,62vw)]"
        :class="image.config.format === 'svg' ? '' : '[image-rendering:pixelated]'"
      >
    </div>

    <slot
      v-else
      name="idle"
    />
  </div>
</template>
