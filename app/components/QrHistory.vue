<script setup lang="ts">
import type { HistoryItem } from '#shared/types/history'
import type { QrConfig } from '#shared/types/qr'
import { HISTORY_LIMIT, sameQrConfig } from '#shared/utils/history'

const props = defineProps<{
  items: readonly HistoryItem[]
  /** Falso até ler o armazenamento do navegador: mostra um esqueleto. */
  ready: boolean
  /** Configuração que está no Destaque agora, para marcar o item correspondente. */
  current: QrConfig | null
  saveError: string | null
}>()
const emit = defineEmits<{ select: [item: HistoryItem], clear: [] }>()

/** Atualiza o "há N min" a cada minuto. */
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  now.value = Date.now()
  timer = setInterval(() => (now.value = Date.now()), 60_000)
})
onBeforeUnmount(() => clearInterval(timer))

const isCurrent = (item: HistoryItem): boolean => props.current !== null && sameQrConfig(item.config, props.current)

const dialog = ref<HTMLDialogElement | null>(null)
const title = ref<HTMLElement | null>(null)

function askClear(): void {
  if (!dialog.value) return
  dialog.value.returnValue = ''
  dialog.value.showModal()
}

/** O <dialog> fecha pelos botões (form method="dialog"), por Esc ou por clique no fundo escurecido. */
function onDialogClose(): void {
  if (dialog.value?.returnValue !== 'confirm') return
  emit('clear')
  // O botão "Limpar", que tinha o foco, some com a lista vazia: o foco vai para o título da seção.
  title.value?.focus()
}

/** O conteúdo fica num <div> interno: um clique cujo alvo é o próprio <dialog> foi no fundo. */
function onDialogClick(event: MouseEvent): void {
  if (event.target === dialog.value) dialog.value?.close()
}
</script>

<template>
  <section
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
          Os últimos {{ HISTORY_LIMIT }} QR Codes que você gerar ficam aqui, mesmo depois de fechar o navegador.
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
            :now="now"
            @select="emit('select', $event)"
          />
        </li>
      </ul>
    </div>

    <dialog
      ref="dialog"
      class="m-auto w-[min(420px,calc(100%-32px))] rounded-card border border-line bg-surface p-0 text-ink shadow-raised backdrop:bg-navy/45"
      aria-labelledby="clear-title"
      @close="onDialogClose"
      @click="onDialogClick"
    >
      <div class="p-6">
        <h2
        id="clear-title"
        class="text-xl font-bold text-navy"
      >
        Limpar o histórico?
      </h2>
      <p class="mt-2 text-sm text-ink-2">
        {{ items.length === 1 ? 'O QR Code salvo' : `Os ${items.length} QR Codes salvos` }} neste navegador {{ items.length === 1 ? 'será apagado' : 'serão apagados' }}. Isso não pode ser desfeito.
      </p>
      <form
        method="dialog"
        class="mt-5 flex flex-wrap justify-end gap-2"
      >
        <button
          class="btn btn-ghost"
          value="cancel"
        >
          Cancelar
        </button>
        <button
          class="btn btn-danger"
          value="confirm"
          autofocus
        >
          <AppIcon name="trash" />Limpar histórico
        </button>
      </form>
      </div>
    </dialog>
  </section>
</template>
