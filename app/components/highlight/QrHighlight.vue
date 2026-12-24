<script setup lang="ts">
import { CONTENT_CODECS, summaryText } from '#shared/utils/content'
import type { QrError } from '#shared/types/qr'
import type { GeneratedQr, QrGenerationStatus } from '~/composables/useQrGenerator'

const props = defineProps<{
  status: QrGenerationStatus
  image: GeneratedQr | null
  error: QrError | null
}>()
defineEmits<{ retry: [], download: [] }>()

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

    <QrStage
      :status="status"
      :image="image"
      :error="error"
      loading-text="Gerando seu QR Code…"
      :alt="`QR Code de: ${summary}`"
      @retry="$emit('retry')"
    >
      <template #idle>
        <div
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
      </template>
    </QrStage>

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
      </div>
      <QrShare :config="image.config">
        <button
          class="btn btn-primary max-sm:basis-full"
          type="button"
          @click="$emit('download')"
        >
          <AppIcon name="download" />Baixar {{ formatLabel }}
        </button>
      </QrShare>
    </div>
    <div
      v-else
      class="h-5"
    />
  </section>
</template>
