<script setup lang="ts">
import type { HistoryItem } from '#shared/types/history'
import type { QrConfig } from '#shared/types/qr'
import { findSameConfig } from '#shared/utils/history'
import { validateQrConfig } from '#shared/utils/qr-options'
import type { QrGenerationOutcome } from '~/composables/useQrGenerator'
import type { ConfirmDialogApi } from '~/utils/confirm'
import { EDIT_CONFLICT_MESSAGE, editSaveBlock, hasUnsavedPreview } from '~/utils/edit'

const form = ref<QrFormState>(toQrFormState())
const generator = useQrGenerator()
const history = useHistoryStore()
const { download } = useQrDownload()
const toast = useToast()

// Depois da hidratação: o HTML do servidor vem sem o histórico, que só existe no navegador.
onMounted(() => history.load())

/** Configuração no Destaque, para o histórico marcar o item correspondente. */
const currentConfig = computed(() =>
  generator.status.value === 'success' ? generator.image.value?.config ?? null : null
)

/** Item aberto no formulário em modo de Edição, ou null. */
const editing = ref<HistoryItem | null>(null)
/** Motivo do último bloqueio do formulário. Some quando o usuário mexe em algum campo. */
const conflict = ref<string | null>(null)
watch(form, () => (conflict.value = null), { deep: true })

/** Configuração válida do formulário, ou null se algum campo está inválido. */
const formConfig = computed(() => {
  const validation = validateQrConfig(form.value)
  return validation.ok ? validation.config : null
})

/** Na Edição: por que "Salvar alterações" está bloqueado, ou null se pode salvar. */
const saveBlock = computed(() => editing.value
  ? editSaveBlock({ editing: editing.value, form: formConfig.value, shown: currentConfig.value, items: history.items })
  : null)

const confirm = useTemplateRef<ConfirmDialogApi>('confirm')

// O item em Edição saiu do histórico por outro caminho (ex.: outra aba): a Edição termina.
watch(() => history.items, (items) => {
  if (!editing.value || items.some(item => item.id === editing.value!.id)) return
  editing.value = null
  toast.info('O item em edição saiu do histórico. O formulário continua com os valores.')
})

const highlight = useTemplateRef<{ $el: HTMLElement }>('highlight')
const formCard = useTemplateRef<HTMLElement>('formCard')

const reduceMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Traz o Destaque para a tela quando ele não está visível: no celular ele fica abaixo do
 * formulário; no desktop, acima do histórico. Se o topo já aparece, não rola.
 */
function revealHighlight(): void {
  const el = highlight.value?.$el
  if (!el) return
  const { top } = el.getBoundingClientRect()
  if (top >= 64 && top <= window.innerHeight * 0.6) return
  el.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })
}

/** Aviso de cada Geração, depois que ela termina. Os detalhes do erro ficam no Destaque. */
function notify(outcome: QrGenerationOutcome): void {
  if (!outcome) return
  if (!outcome.ok) toast.error('Não foi possível gerar o QR Code. Veja o motivo no Destaque.')
  else if (outcome.write.kind === 'none') toast.info('Carregado do histórico.')
  else if (outcome.write.kind === 'preview') toast.info('Prévia pronta. Clique em "Salvar alterações" para atualizar o histórico.')
  else if (history.saveError) toast.error('QR Code gerado, mas não foi possível salvá-lo no histórico.')
  else toast.success('QR Code gerado e salvo no histórico.')
}

/** Sai da Edição sem perguntar (o chamador já confirmou, ou não há o que perder). */
function endEdit(): void {
  editing.value = null
  conflict.value = null
}

/**
 * Antes de sair da Edição: se há uma prévia gerada e não salva, pede confirmação.
 * Resolve true se pode sair (e já saiu).
 */
async function leaveEdit(): Promise<boolean> {
  const item = editing.value
  if (!item) return true
  if (hasUnsavedPreview(item, currentConfig.value)) {
    const confirmed = await confirm.value?.open({
      title: 'Descartar as alterações?',
      message: `A prévia gerada não foi salva. "${truncateText(item.config.data)}" continua como estava no histórico.`,
      confirmLabel: 'Descartar',
      confirmIcon: 'close'
    })
    if (!confirmed) return false
  }
  endEdit()
  return true
}

async function onSubmit(config: QrConfig): Promise<void> {
  const item = editing.value
  if (!item) {
    const pending = generator.generate(config)
    revealHighlight()
    notify(await pending)
    return
  }
  // Edição: "Gerar" só mostra a prévia; quem grava é o "Salvar alterações".
  // Ficaria igual a outro item: bloqueia antes de chamar a API.
  if (findSameConfig(history.items, config, item.id)) {
    conflict.value = EDIT_CONFLICT_MESSAGE
    return
  }
  const pending = generator.preview(config)
  revealHighlight()
  notify(await pending)
}

/** Salva a Edição: grava a Configuração que o Destaque mostra. A imagem já veio; não chama a API de novo. */
async function onSave(): Promise<void> {
  const item = editing.value
  const config = formConfig.value
  if (!item || !config || saveBlock.value) return
  await history.replace(item.id, config)
  endEdit()
  if (history.saveError) toast.error('As alterações valem nesta aba, mas não foi possível salvá-las neste navegador.')
  else toast.success('Alterações salvas no histórico.')
}

/** Clique no histórico: preenche o formulário e reexibe no Destaque, sem gravar de novo. */
async function onSelect(item: HistoryItem): Promise<void> {
  if (!(await leaveEdit())) return
  form.value = toQrFormState(item.config)
  const pending = generator.show(item.config)
  revealHighlight()
  notify(await pending)
}

/** Editar: abre o item no formulário (e no Destaque) e leva o foco ao Conteúdo. */
async function onEdit(item: HistoryItem): Promise<void> {
  if (editing.value?.id !== item.id) {
    if (!(await leaveEdit())) return
    editing.value = item
    form.value = toQrFormState(item.config)
    void generator.show(item.config)
  }
  formCard.value?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })
  document.getElementById('qr-data')?.focus({ preventScroll: true })
}

async function onCancelEdit(): Promise<void> {
  await leaveEdit()
}

async function onRetry(): Promise<void> {
  notify(await generator.retry())
}

function onDownload(): void {
  const image = generator.image.value
  if (image) toast.success(`Download iniciado: ${download(image)}`)
}

async function onRemove(item: HistoryItem): Promise<void> {
  // A exclusão já foi confirmada no diálogo dela: sai da Edição sem perguntar de novo.
  if (editing.value?.id === item.id) endEdit()
  await history.remove(item.id)
  if (history.saveError) toast.error('O QR Code saiu da lista, mas não foi possível salvar a mudança neste navegador.')
  else toast.success('QR Code excluído do histórico.')
}

async function onClear(): Promise<void> {
  endEdit()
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
        ref="formCard"
        class="card scroll-mt-20"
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
          :loading="generator.generating.value"
          :editing="editing"
          :conflict="conflict"
          :save-block="saveBlock"
          @submit="onSubmit"
          @save="onSave"
          @cancel-edit="onCancelEdit"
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
      :editing-id="editing?.id ?? null"
      :save-error="history.saveError"
      @select="onSelect"
      @edit="onEdit"
      @remove="onRemove"
      @clear="onClear"
    />

    <AppConfirmDialog ref="confirm" />
  </div>
</template>
