<script setup lang="ts">
import type { Content } from '#shared/types/content'
import type { HistoryItem } from '#shared/types/history'
import type { QrPreferences } from '#shared/types/preferences'
import type { QrConfig, QrConfigField, QrFieldErrors } from '#shared/types/qr'
import { contrastRatio, LOW_CONTRAST_RATIO } from '#shared/utils/color'
import { summaryText } from '#shared/utils/content'
import { validatePreferences } from '#shared/utils/preferences'
import { QR_DATA_MAX_BYTES } from '#shared/utils/qr-options'
import type { ContentErrors, QrFormState } from '~/utils/qr-form'

const form = defineModel<QrFormState>({ required: true })
const props = defineProps<{
  loading: boolean
  /** Item aberto em modo de Edição: o formulário salva por cima dele. */
  editing: HistoryItem | null
  /** Por que a última tentativa foi bloqueada (ex.: Configuração repetida no histórico). */
  conflict: string | null
  /** Por que o "Salvar" está bloqueado, ou null se pode salvar. */
  saveBlock: string | null
  /** O que a pessoa precisa saber antes de salvar (ex.: o histórico está cheio), ou null. Não bloqueia. */
  saveNotice: string | null
  /** O "Salvar" aparece: na Edição, ou depois da primeira Geração com sucesso. */
  showSave: boolean
  /** O padrão em vigor: as Preferências salvas ou o Padrão original. */
  defaultAppearance: QrPreferences
  /** Há Preferências salvas. */
  hasPreferences: boolean
}>()
const emit = defineEmits<{
  submit: [config: QrConfig, content: Content]
  save: []
  cancelEdit: []
  savePreferences: [preferences: QrPreferences]
  restorePreferences: []
}>()

/**
 * O "Salvar" bloqueado usa aria-disabled, e não disabled: continua focável pelo teclado,
 * e o leitor de tela lê o motivo (aria-describedby).
 */
function onSave(): void {
  if (props.saveBlock || props.loading) return
  emit('save')
}

/**
 * Depois da primeira tentativa de gerar, todos os erros aparecem, ao vivo. Antes dela, só os dos
 * campos do Conteúdo de que a pessoa já saiu.
 */
const submitted = ref(false)
const { visited, onFocusout, reset: resetVisited } = useVisitedFields()
// Trocar de tipo ou abrir um item (a página troca o objeto do formulário) recomeça sem erros.
watch([form, () => form.value.contentType], () => {
  submitted.value = false
  resetVisited()
})

const validation = computed(() => validateQrForm(form.value))
const errors = computed<QrFieldErrors>(() =>
  submitted.value && !validation.value.ok ? validation.value.errors : {}
)
const contentErrors = computed<ContentErrors>(() => {
  if (validation.value.ok) return {}
  const all = validation.value.contentErrors
  return submitted.value ? all : visitedContentErrors(form.value, all, visited.value)
})

/** O texto montado passou do limite. Também aparece ao sair do campo que o fez passar. */
const tooLong = computed(() => {
  if (validation.value.ok || !(submitted.value || visited.value.size)) return undefined
  return validation.value.errors.data
})
/** No Texto o contador está sempre no campo; nos outros tipos, só aparece perto do limite. */
const bytes = computed(() => contentBytes(form.value))
const showBytes = computed(() => form.value.contentType !== 'text' && bytes.value > QR_DATA_MAX_BYTES * 0.9)

/** Aviso, não erro: contraste baixo ainda gera, mas alguns leitores podem não reconhecer. */
const lowContrast = computed(() => {
  const { color, bgColor } = form.value
  if (errors.value.color || errors.value.bgColor || color.toLowerCase() === bgColor.toLowerCase()) return null
  const ratio = contrastRatio(color, bgColor)
  return ratio < LOW_CONTRAST_RATIO ? ratio : null
})

/** A Aparência do formulário, ou null se inválida. Não depende de o Conteúdo estar preenchido. */
const appearance = computed(() => validatePreferences(form.value))

/** Os campos depois do Conteúdo, na ordem da tela. */
type OptionField = Exclude<QrConfigField, 'data'>
const OPTION_FIELDS: OptionField[] = ['size', 'color', 'bgColor', 'format']
const FIELD_IDS: Record<OptionField, string> = {
  size: 'qr-size',
  color: 'qr-color',
  bgColor: 'qr-bg-color',
  format: 'qr-format'
}

const content = useTemplateRef<HTMLElement>('content')

/** Leva o foco ao primeiro campo do Conteúdo. A página usa ao abrir um item na Edição. */
function focusContent(): void {
  content.value?.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true })
}
defineExpose({ focusContent })

async function onSubmit(): Promise<void> {
  submitted.value = true
  const result = validation.value
  if (result.ok) {
    emit('submit', result.config, result.content)
    return
  }
  // Depois do nextTick, os campos inválidos do Conteúdo já estão marcados.
  await nextTick()
  const invalid = content.value?.querySelector<HTMLElement>('[aria-invalid="true"]')
  const option = OPTION_FIELDS.find(field => result.errors[field])
  if (invalid) invalid.focus()
  else if (result.errors.data) focusContent()
  else if (option) document.getElementById(FIELD_IDS[option])?.focus()
}

/** Ctrl/⌘ + Enter gera direto dos campos do Conteúdo. */
function onContentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    onSubmit()
  }
}
</script>

<template>
  <form
    class="flex flex-col gap-4.5 px-5 pt-4 pb-5"
    novalidate
    @submit.prevent="onSubmit"
  >
    <div
      v-if="editing"
      class="flex items-center gap-2.5 rounded-xl bg-navy py-1.5 pr-1.5 pl-3.5 text-sm text-white"
      role="status"
    >
      <AppIcon
        name="edit"
        class="size-4 text-navy-accent"
      />
      <span class="min-w-0 flex-1 truncate">Editando: <b class="font-semibold">{{ summaryText(editing.content) }}</b></span>
      <button
        type="button"
        class="btn btn-sm shrink-0 bg-white/10 text-white hover:bg-white/20"
        @click="emit('cancelEdit')"
      >
        Cancelar
      </button>
    </div>

    <QrContentTypeField
      v-model="form.contentType"
      data-tour="content-type"
    />

    <div
      ref="content"
      class="flex min-w-0 flex-col gap-1.75"
      @keydown="onContentKeydown"
      @focusout="onFocusout"
    >
      <TextContent
        v-if="form.contentType === 'text'"
        v-model="form.contents.text"
        :error="contentErrors.text?.text ?? tooLong"
      />
      <UrlContent
        v-else-if="form.contentType === 'url'"
        v-model="form.contents.url"
        :errors="contentErrors.url"
      />
      <WifiContent
        v-else-if="form.contentType === 'wifi'"
        v-model="form.contents.wifi"
        :errors="contentErrors.wifi"
      />
      <ContactContent
        v-else-if="form.contentType === 'contact'"
        v-model="form.contents.contact"
        :errors="contentErrors.contact"
      />
      <WhatsAppContent
        v-else-if="form.contentType === 'whatsapp'"
        v-model="form.contents.whatsapp"
        :errors="contentErrors.whatsapp"
      />
      <PixContent
        v-else-if="form.contentType === 'pix'"
        v-model="form.contents.pix"
        v-model:keys="form.pixKeys"
        :errors="contentErrors.pix"
      />
      <AppStoreContent
        v-else-if="form.contentType === 'app-store'"
        v-model="form.contents['app-store']"
        :errors="contentErrors['app-store']"
      />
      <template v-if="showBytes">
        <FieldError
          id="qr-content-error"
          :message="tooLong && 'O conteúdo ficou longo demais para caber num QR Code. Encurte algum campo.'"
        />
        <p class="text-right text-xs text-ink-3">
          <ByteCounter :bytes="bytes" />
        </p>
      </template>
    </div>

    <QrSizeField
      v-model="form.size"
      data-tour="appearance"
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
      data-tour="appearance"
      :error="errors.format"
    />

    <!-- Fora da Edição, para não confundir com o "Salvar alterações". -->
    <QrPreferencesActions
      v-if="!editing"
      data-tour="appearance"
      :appearance="appearance"
      :current="defaultAppearance"
      :has-saved="hasPreferences"
      @save="emit('savePreferences', $event)"
      @restore="emit('restorePreferences')"
    />

    <p
      v-if="conflict"
      class="flex items-start gap-2.5 rounded-xl bg-err-soft px-3.5 py-2.75 text-sm leading-[1.4] text-err"
      role="alert"
    >
      <AppIcon
        name="alert"
        class="mt-px"
      />
      <span>{{ conflict }}</span>
    </p>

    <div
      class="grid gap-2"
      data-tour="generate"
      :class="showSave ? 'sm:grid-cols-2' : ''"
    >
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
      <button
        v-if="showSave"
        class="btn btn-secondary w-full aria-disabled:cursor-not-allowed aria-disabled:opacity-55 aria-disabled:hover:border-line-strong"
        type="button"
        :aria-disabled="!!saveBlock || loading"
        :aria-describedby="saveBlock || saveNotice ? 'qr-save-hint' : undefined"
        @click="onSave"
      >
        <AppIcon name="check" />{{ editing ? 'Salvar alterações' : 'Salvar no histórico' }}
      </button>
    </div>
    <p
      v-if="showSave && saveBlock"
      id="qr-save-hint"
      class="-mt-2.5 text-xs text-ink-3"
    >
      {{ saveBlock }}
    </p>
    <p
      v-else-if="showSave && saveNotice"
      id="qr-save-hint"
      class="flex items-start gap-2.5 rounded-xl bg-warn-soft px-3.5 py-2.75 text-sm leading-[1.4] text-warn-ink"
      role="status"
    >
      <AppIcon
        name="alert"
        class="mt-px"
      />
      <span class="min-w-0 [overflow-wrap:anywhere]">{{ saveNotice }}</span>
    </p>
  </form>
</template>
