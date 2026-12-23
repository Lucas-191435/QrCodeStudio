<script setup lang="ts">
import type { QrConfig, QrConfigField, QrFieldErrors } from '#shared/types/qr'
import { contrastRatio, LOW_CONTRAST_RATIO } from '#shared/utils/color'
import { QR_DATA_MAX_BYTES, utf8ByteLength, validateQrConfig } from '#shared/utils/qr-options'
import type { QrFormState } from '~/utils/qr-form'

const form = defineModel<QrFormState>({ required: true })
defineProps<{ loading: boolean }>()
const emit = defineEmits<{ submit: [config: QrConfig] }>()

/** Os erros só aparecem depois da primeira tentativa de gerar; daí em diante, ao vivo. */
const submitted = ref(false)
const validation = computed(() => validateQrConfig(form.value))
const errors = computed<QrFieldErrors>(() =>
  submitted.value && !validation.value.ok ? validation.value.errors : {}
)

const dataBytes = computed(() => utf8ByteLength(form.value.data))
/** Contador de bytes: amarelo acima de 90% do limite, vermelho acima do limite. */
const bytesClass = computed(() =>
  dataBytes.value > QR_DATA_MAX_BYTES ? 'text-err' : dataBytes.value > QR_DATA_MAX_BYTES * 0.9 ? 'text-warn' : ''
)

/** Aviso, não erro: contraste baixo ainda gera, mas alguns leitores podem não reconhecer. */
const lowContrast = computed(() => {
  const { color, bgColor } = form.value
  if (errors.value.color || errors.value.bgColor || color.toLowerCase() === bgColor.toLowerCase()) return null
  const ratio = contrastRatio(color, bgColor)
  return ratio < LOW_CONTRAST_RATIO ? ratio : null
})

const FIELD_ORDER: QrConfigField[] = ['data', 'size', 'color', 'bgColor', 'format']
const FIELD_IDS: Record<QrConfigField, string> = {
  data: 'qr-data',
  size: 'qr-size',
  color: 'qr-color',
  bgColor: 'qr-bg-color',
  format: 'qr-format'
}

async function onSubmit(): Promise<void> {
  submitted.value = true
  const result = validation.value
  if (result.ok) {
    emit('submit', result.config)
    return
  }
  const first = FIELD_ORDER.find(field => result.errors[field])
  await nextTick()
  if (first) document.getElementById(FIELD_IDS[first])?.focus()
}

/** Ctrl/⌘ + Enter gera direto do campo de Conteúdo. */
function onDataKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    onSubmit()
  }
}

const formatBytes = (n: number): string => n.toLocaleString('pt-BR')
</script>

<template>
  <form
    class="flex flex-col gap-4.5 px-5 pt-4 pb-5"
    novalidate
    @submit.prevent="onSubmit"
  >
    <div class="flex min-w-0 flex-col gap-1.75">
      <label
        :for="FIELD_IDS.data"
        class="field-label"
      >Conteúdo</label>
      <textarea
        :id="FIELD_IDS.data"
        v-model="form.data"
        class="min-h-26 w-full resize-y rounded-xl border border-line-strong bg-surface px-3.5 py-2.75 leading-[1.45] transition-[border-color,box-shadow] duration-150 placeholder:text-ink-3 focus:border-brand focus:ring-4 focus:ring-brand/18 focus:outline-none aria-invalid:border-err"
        placeholder="https://supranet.com.br ou qualquer texto"
        :aria-invalid="!!errors.data"
        :aria-describedby="`qr-data-hint${errors.data ? ' qr-data-error' : ''}`"
        @keydown="onDataKeydown"
      />
      <p
        id="qr-data-hint"
        class="flex justify-between gap-2.5 text-xs text-ink-3"
      >
        <span>Texto livre ou URL. <kbd class="rounded-md border border-b-2 border-line-strong bg-surface-2 px-1.25 font-sans text-2xs font-semibold">Ctrl</kbd> + <kbd class="rounded-md border border-b-2 border-line-strong bg-surface-2 px-1.25 font-sans text-2xs font-semibold">Enter</kbd> gera.</span>
        <span
          class="font-semibold whitespace-nowrap tabular-nums"
          :class="bytesClass"
        >{{ formatBytes(dataBytes) }} / {{ formatBytes(QR_DATA_MAX_BYTES) }} bytes</span>
      </p>
      <FieldError
        id="qr-data-error"
        :message="errors.data"
      />
    </div>

    <QrSizeField
      v-model="form.size"
      :error="errors.size"
    />

    <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      <QrColorField
        :id="FIELD_IDS.color"
        v-model="form.color"
        label="Cor do QR"
        :presets="QR_COLOR_PRESETS"
        :error="errors.color"
      />
      <QrColorField
        :id="FIELD_IDS.bgColor"
        v-model="form.bgColor"
        label="Cor de fundo"
        :presets="BG_COLOR_PRESETS"
        :error="errors.bgColor"
      />
    </div>
    <p
      v-if="lowContrast"
      class="flex items-start gap-2.5 rounded-xl bg-warn-soft px-3.5 py-2.75 text-sm leading-[1.4] text-warn-ink"
      role="status"
    >
      <AppIcon
        name="alert"
        class="mt-px"
      />
      <span>Contraste baixo entre as cores ({{ lowContrast.toFixed(1).replace('.', ',') }}:1). Alguns leitores podem não reconhecer o QR Code; prefira um QR escuro sobre fundo claro.</span>
    </p>

    <QrFormatField
      v-model="form.format"
      :error="errors.format"
    />

    <button
      class="btn btn-primary w-full"
      type="submit"
      :disabled="loading"
    >
      <span
        v-if="loading"
        class="size-4.5 shrink-0 animate-spin rounded-full border-[2.5px] border-white/35 border-t-white"
        aria-hidden="true"
      />
      <AppIcon
        v-else
        name="spark"
      />
      <span>{{ loading ? 'Gerando…' : 'Gerar QR Code' }}</span>
    </button>
  </form>
</template>
