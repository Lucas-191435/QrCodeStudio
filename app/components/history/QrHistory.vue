<script setup lang="ts">
import type { HistoryItem } from '#shared/types/history'
import type { QrConfig } from '#shared/types/qr'
import { summaryText } from '#shared/utils/content'
import { HISTORY_LIMIT, sameQrConfig } from '#shared/utils/history'
import type { ConfirmDialogApi } from '~/utils/confirm'

const props = defineProps<{
  items: readonly HistoryItem[]
  /** Falso até ler o armazenamento do navegador: mostra um esqueleto. */
  ready: boolean
  /** Configuração que está no Destaque agora, para marcar o item correspondente. */
  current: QrConfig | null
  /** Id do item aberto no formulário em modo de Edição. */
  editingId: string | null
  saveError: string | null
}>()
const emit = defineEmits<{
  select: [item: HistoryItem]
  edit: [item: HistoryItem]
  /** Só depois da confirmação. */
  remove: [item: HistoryItem]
  /** Só depois da confirmação. */
  clear: []
}>()

/** Atualiza o "há N min" a cada minuto. */
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  now.value = Date.now()
  timer = setInterval(() => (now.value = Date.now()), 60_000)
})
onBeforeUnmount(() => clearInterval(timer))

const isCurrent = (item: HistoryItem): boolean => props.current !== null && sameQrConfig(item.config, props.current)

const confirm = useTemplateRef<ConfirmDialogApi>('confirm')
const section = useTemplateRef<HTMLElement>('section')
const title = useTemplateRef<HTMLElement>('title')

/**
 * Para onde o foco vai quando a lista mudar depois de uma exclusão: o id do item vizinho,
 * ou 'title' se a lista ficar vazia. O botão que tinha o foco some junto com o item.
 */
let pendingFocus: string | null = null

watch(() => props.items, async () => {
  if (!pendingFocus) return
  const target = pendingFocus
  pendingFocus = null
  await nextTick()
  const button = target === 'title'
    ? null
    : section.value?.querySelector<HTMLElement>(`[data-history-id="${CSS.escape(target)}"] [data-role="select"]`)
  ;(button ?? title.value)?.focus()
})

async function askRemove(item: HistoryItem): Promise<void> {
  const confirmed = await confirm.value?.open({
    title: 'Excluir este QR Code?',
    message: `"${truncateText(summaryText(item.content))}" sai do histórico deste navegador. Isso não pode ser desfeito.`,
    confirmLabel: 'Excluir'
  })
  if (!confirmed) return
  const index = props.items.findIndex(existing => existing.id === item.id)
  const neighbor = props.items[index + 1] ?? props.items[index - 1]
  pendingFocus = neighbor?.id ?? 'title'
  emit('remove', item)
}

async function askClear(): Promise<void> {
  const count = props.items.length
  const confirmed = await confirm.value?.open({
    title: 'Limpar o histórico?',
    message: `${count === 1 ? 'O QR Code salvo' : `Os ${count} QR Codes salvos`} neste navegador ${count === 1 ? 'será apagado' : 'serão apagados'}. Isso não pode ser desfeito.`,
    confirmLabel: 'Limpar histórico'
  })
  if (!confirmed) return
  // O botão "Limpar", que tinha o foco, some com a lista vazia: o foco vai para o título da seção.
  pendingFocus = 'title'
  emit('clear')
}
</script>

<template>
  <section
    ref="section"
    class="card"
    aria-labelledby="history-title"
  >
    <div class="card-head">
      <span
        class="step"
        aria-hidden="true"
      >3</span>
      <h2
        id="history-title"
        ref="title"
        class="card-title"
        tabindex="-1"
      >
        Histórico
      </h2>
      <span
        v-if="ready"
        class="pill"
      >{{ items.length }} de {{ HISTORY_LIMIT }}</span>
      <div class="ml-auto flex items-center gap-2">
        <button
          v-if="ready && items.length"
          class="btn btn-ghost btn-sm"
          type="button"
          @click="askClear"
        >
          <AppIcon name="trash" />Limpar
        </button>
      </div>
    </div>

    <div class="flex flex-col gap-3 px-5 pt-4 pb-5 max-sm:px-4">
      <p
        v-if="saveError"
        class="flex items-start gap-2.5 rounded-xl bg-err-soft px-3.5 py-2.75 text-sm leading-[1.4] text-err"
        role="alert"
      >
        <AppIcon
          name="alert"
          class="mt-px"
        />
        <span>{{ saveError }}</span>
      </p>

      <div
        v-if="!ready"
        class="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3 max-sm:grid-cols-1"
        aria-busy="true"
      >
        <span class="sr-only">Carregando o histórico…</span>
        <div
          v-for="n in 3"
          :key="n"
          class="h-20.5 animate-shimmer rounded-xl bg-shimmer"
          aria-hidden="true"
        />
      </div>

      <div
        v-else-if="!items.length"
        class="flex flex-col items-center gap-1 rounded-xl border-[1.5px] border-dashed border-line-strong bg-surface-2 px-5 py-8.5 text-center text-ink-2"
      >
        <AppIcon
          name="history"
          class="size-8.5 stroke-[1.5] text-ink-3"
        />
        <h3 class="mt-1 text-base font-bold text-navy">
          Nenhum QR Code ainda
        </h3>
        <p class="text-sm">
          Os últimos {{ HISTORY_LIMIT }} QR Codes que você salvar ficam aqui, mesmo depois de fechar o navegador.
        </p>
      </div>

      <ul
        v-else
        class="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3 max-sm:grid-cols-1"
      >
        <li
          v-for="item in items"
          :key="item.id"
          class="min-w-0"
        >
          <QrHistoryItem
            :item="item"
            :current="isCurrent(item)"
            :editing="item.id === editingId"
            :now="now"
            @select="emit('select', $event)"
            @edit="emit('edit', $event)"
            @remove="askRemove"
          />
        </li>
      </ul>
    </div>

    <AppConfirmDialog ref="confirm" />
  </section>
</template>
