<script setup lang="ts">
import type { Content } from '#shared/types/content'
import type { HistoryItem } from '#shared/types/history'
import type { QrPreferences } from '#shared/types/preferences'
import type { QrConfig } from '#shared/types/qr'
import { summaryText } from '#shared/utils/content'
import { evictedByAdding, findSameConfig, HISTORY_LIMIT } from '#shared/utils/history'
import type { QrGenerationOutcome } from '~/composables/useQrGenerator'
import type { ConfirmDialogApi } from '~/utils/confirm'
import { currentDraft, EDIT_CONFLICT_MESSAGE, saveBlock as getSaveBlock, showSave as getShowSave } from '~/utils/draft'

const form = ref<QrFormState>(emptyQrFormState())
const generator = useQrGenerator()
const history = useHistoryStore()
const preferences = usePreferencesStore()
const { applySaved, restore } = usePreferredAppearance(form)
const { download } = useQrDownload()
const toast = useToast()

// Depois da hidratação: o HTML do servidor vem sem o histórico e as Preferências, que só existem no navegador.
// O aviso de F5 também só existe no navegador (no servidor não há window).
onMounted(() => {
  history.load()
  applySaved()
  window.addEventListener('beforeunload', onBeforeUnload)
})
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))

/** Configuração no Destaque, para o histórico marcar o item correspondente. */
const currentConfig = computed(() =>
  generator.status.value === 'success' ? generator.image.value?.config ?? null : null
)

/** Item aberto no formulário em modo de Edição, ou null. */
const editing = ref<HistoryItem | null>(null)
/** Motivo do último bloqueio do formulário. Some quando o usuário mexe em algum campo. */
const conflict = ref<string | null>(null)
watch(form, () => (conflict.value = null), { deep: true })

/** Configuração e conteúdo do formulário, ou null se algum campo está inválido. */
const validForm = computed(() => {
  const validation = validateQrForm(form.value)
  return validation.ok ? validation : null
})

/** O Rascunho: gerado e ainda não salvo (na criação ou na Edição), ou null. */
const draft = computed(() => currentDraft({
  editing: editing.value,
  shown: currentConfig.value,
  shownKind: generator.shownKind.value,
  items: history.items
}))

/** Por que o "Salvar" está bloqueado, ou null se pode salvar. Vale na criação e na Edição. */
const saveBlock = computed(() => getSaveBlock({
  editing: editing.value,
  form: validForm.value?.config ?? null,
  shown: currentConfig.value,
  items: history.items
}))

/** Aviso, não bloqueio: com o histórico cheio, salvar um QR Code novo tira o mais antigo. A Edição não tira nenhum. */
const saveNotice = computed(() => {
  if (editing.value || saveBlock.value || !currentConfig.value) return null
  const evicted = evictedByAdding(history.items, currentConfig.value)
  return evicted && `O histórico está cheio (${HISTORY_LIMIT} de ${HISTORY_LIMIT}). Ao salvar, o mais antigo sai: "${truncateText(summaryText(evicted.content))}".`
})

/** Houve alguma Geração com sucesso nesta página: a partir daí o "Salvar" aparece na criação. */
const everGenerated = ref(false)
const showSave = computed(() => getShowSave({ editing: editing.value, everGenerated: everGenerated.value }))

const confirm = useTemplateRef<ConfirmDialogApi>('confirm')

// O item em Edição saiu do histórico por outro caminho (ex.: outra aba): a Edição termina.
watch(() => history.items, (items) => {
  if (!editing.value || items.some(item => item.id === editing.value!.id)) return
  editing.value = null
  toast.info('O item em edição saiu do histórico. O formulário continua com os valores.')
})

const highlight = useTemplateRef<{ $el: HTMLElement }>('highlight')
const formCard = useTemplateRef<HTMLElement>('formCard')
const qrForm = useTemplateRef<{ focusContent: () => void }>('qrForm')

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
  else if (outcome.kind === 'show') toast.info('Carregado do histórico.')
  else if (editing.value) toast.info('QR Code gerado. Clique em "Salvar alterações" para atualizar o histórico.')
  else if (!draft.value) toast.info('QR Code gerado. Ele já está salvo no histórico.')
  else toast.info('QR Code gerado. Clique em "Salvar no histórico" para guardá-lo.')
}

/** Depois de cada Geração: registra que já houve uma com sucesso e avisa. */
function afterGenerate(outcome: QrGenerationOutcome): void {
  if (outcome?.ok && outcome.kind === 'generate') everGenerated.value = true
  notify(outcome)
}

/** Sai da Edição sem perguntar (o chamador já confirmou, ou não há o que perder). */
function endEdit(): void {
  editing.value = null
  conflict.value = null
}

/**
 * Antes de trocar o formulário (reexibir ou editar um item): se há um Rascunho, pede para
 * descartá-lo. Resolve true se pode seguir; a Edição, se havia, já terminou.
 */
async function leaveDraft(): Promise<boolean> {
  if (draft.value && !(await confirmDiscard())) return false
  endEdit()
  return true
}

/** Diálogo de descartar o Rascunho, com o texto do modo atual. */
async function confirmDiscard(): Promise<boolean> {
  const item = editing.value
  const shown = generator.image.value
  const confirmed = await confirm.value?.open(item
    ? {
        title: 'Descartar as alterações?',
        message: `O QR Code gerado não foi salvo. "${truncateText(summaryText(item.content))}" continua como estava no histórico.`,
        confirmLabel: 'Descartar',
        confirmIcon: 'close'
      }
    : {
        title: 'Descartar o QR Code não salvo?',
        message: `"${truncateText(shown ? summaryText(shown.content) : '')}" ainda não foi salvo no histórico.`,
        confirmLabel: 'Descartar',
        confirmIcon: 'close'
      })
  return confirmed === true
}

/** F5 ou fechar a aba com um Rascunho: o navegador mostra o aviso padrão dele. */
function onBeforeUnload(event: BeforeUnloadEvent): void {
  if (!draft.value) return
  event.preventDefault()
  event.returnValue = ''
}

/** "Gerar": mostra no Destaque sem gravar. Quem grava é o "Salvar". */
async function onSubmit(config: QrConfig, content: Content): Promise<void> {
  const item = editing.value
  // Edição que ficaria igual a outro item: bloqueia antes de chamar a API.
  if (item && findSameConfig(history.items, config, item.id)) {
    conflict.value = EDIT_CONFLICT_MESSAGE
    return
  }
  const pending = generator.generate(config, content)
  revealHighlight()
  afterGenerate(await pending)
}

/**
 * "Salvar": grava a Configuração que o Destaque mostra. A imagem já veio; não chama a API de novo.
 * Na criação, grava um item novo; na Edição, substitui o item e sai da Edição.
 */
async function onSave(): Promise<void> {
  const item = editing.value
  if (!validForm.value || saveBlock.value) return
  const { config, content } = validForm.value
  if (!item) {
    const evicted = evictedByAdding(history.items, config)
    await history.add(config, content)
    if (history.saveError) toast.error('O QR Code está na lista desta aba, mas não foi possível salvá-lo neste navegador.')
    else if (evicted) toast.info(`QR Code salvo. O histórico estava cheio, e o mais antigo saiu: "${truncateText(summaryText(evicted.content))}".`, 6000)
    else toast.success('QR Code salvo no histórico.')
    return
  }
  await history.replace(item.id, config, content)
  endEdit()
  if (history.saveError) toast.error('As alterações valem nesta aba, mas não foi possível salvá-las neste navegador.')
  else toast.success('Alterações salvas no histórico.')
}

/** Clique no histórico: preenche o formulário e reexibe no Destaque, sem gravar de novo. */
async function onSelect(item: HistoryItem): Promise<void> {
  if (!(await leaveDraft())) return
  form.value = toQrFormState(item, form.value)
  const pending = generator.show(item.config, item.content)
  revealHighlight()
  notify(await pending)
}

/** Editar: abre o item no formulário (e no Destaque) e leva o foco ao Conteúdo. */
async function onEdit(item: HistoryItem): Promise<void> {
  if (editing.value?.id !== item.id) {
    if (!(await leaveDraft())) return
    editing.value = item
    form.value = toQrFormState(item, form.value)
    void generator.show(item.config, item.content)
  }
  formCard.value?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })
  await nextTick()
  qrForm.value?.focusContent()
}

/**
 * Cancelar a Edição. Sem Rascunho, sai e mantém o formulário. Com Rascunho, pede para descartar;
 * "Descartar" volta o formulário e o Destaque ao item original, que já está salvo (D13).
 */
async function onCancelEdit(): Promise<void> {
  const item = editing.value
  if (!item) return
  if (!draft.value) {
    endEdit()
    return
  }
  if (!(await confirmDiscard())) return
  endEdit()
  form.value = toQrFormState(item, form.value)
  await generator.show(item.config, item.content)
}

async function onRetry(): Promise<void> {
  afterGenerate(await generator.retry())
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

async function onSavePreferences(next: QrPreferences): Promise<void> {
  await preferences.save(next)
  if (preferences.saveError) toast.error(preferences.saveError)
  else toast.success('Preferências salvas. O formulário vai abrir com estes valores.')
}

async function onRestorePreferences(): Promise<void> {
  await restore()
  if (preferences.saveError) toast.error(preferences.saveError)
  else toast.success('Padrão original restaurado.')
}
</script>

<template>
  <div class="flex flex-col gap-5.5">
    <div>
      <p class="mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-brand-ink uppercase before:h-0.75 before:w-5.5 before:rounded-sm before:bg-brand">
        QR Code Studio
      </p>
      <h1 class="text-3xl font-bold tracking-[-0.02em] text-balance text-navy max-sm:text-2xl">
        Seu link, Wi-Fi ou Pix, <em class="text-brand-ink not-italic">pronto para escanear</em>.
      </h1>
      <p class="mt-1.5 max-w-[62ch] text-ink-2">
        Escolha o conteúdo, o tamanho, as cores e o formato. A imagem é gerada na hora pela API pública do goQR.me e você pode salvá-la no histórico.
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
          ref="qrForm"
          v-model="form"
          :loading="generator.generating.value"
          :editing="editing"
          :conflict="conflict"
          :save-block="saveBlock"
          :save-notice="saveNotice"
          :show-save="showSave"
          :default-appearance="preferences.current"
          :has-preferences="preferences.saved !== null"
          @submit="onSubmit"
          @save="onSave"
          @cancel-edit="onCancelEdit"
          @save-preferences="onSavePreferences"
          @restore-preferences="onRestorePreferences"
        />
      </section>

      <!-- Fixo na rolagem quando o formulário é mais alto que a tela. Em janelas baixas, o "Baixar" ficaria cortado. -->
      <QrHighlight
        ref="highlight"
        data-tour="highlight"
        class="scroll-mt-20 lg:[@media(min-height:720px)]:sticky lg:[@media(min-height:720px)]:top-20"
        :status="generator.status.value"
        :image="generator.image.value"
        :error="generator.error.value"
        @retry="onRetry"
        @download="onDownload"
      />
    </div>

    <QrHistory
      data-tour="history"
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
