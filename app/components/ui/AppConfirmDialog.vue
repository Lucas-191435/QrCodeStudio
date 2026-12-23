<script setup lang="ts">
import type { ConfirmDialogApi, ConfirmOptions } from '~/utils/confirm'

const options = ref<ConfirmOptions>({ title: '', message: '', confirmLabel: '' })
const dialog = ref<HTMLDialogElement | null>(null)
/** A página pode ter mais de um diálogo: ids únicos para o aria-labelledby/aria-describedby. */
const id = useId()
let resolveOpen: ((confirmed: boolean) => void) | null = null

/**
 * Diálogo de confirmação com o <dialog> nativo: prende o foco, fecha com Esc e devolve o foco
 * a quem o abriu. Fecha também pelos botões (form method="dialog") ou por clique no fundo.
 */
function open(next: ConfirmOptions): Promise<boolean> {
  resolveOpen?.(false)
  options.value = next
  return new Promise((resolve) => {
    resolveOpen = resolve
    if (!dialog.value) return resolve(false)
    dialog.value.returnValue = ''
    dialog.value.showModal()
  })
}

function onClose(): void {
  // O evento "close" chega numa tarefa à parte. Se o diálogo já foi reaberto antes dele chegar,
  // é o fechamento anterior: não pode responder pela abertura nova.
  if (dialog.value?.open) return
  const resolve = resolveOpen
  resolveOpen = null
  resolve?.(dialog.value?.returnValue === 'confirm')
}

/** O conteúdo fica num <div> interno: um clique cujo alvo é o próprio <dialog> foi no fundo. */
function onClick(event: MouseEvent): void {
  if (event.target === dialog.value) dialog.value?.close()
}

defineExpose<ConfirmDialogApi>({ open })
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[min(420px,calc(100%-32px))] rounded-card border border-line bg-surface p-0 text-ink shadow-raised backdrop:bg-navy/45"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="`${id}-message`"
    @close="onClose"
    @click="onClick"
  >
    <div class="p-6">
      <h2
        :id="`${id}-title`"
        class="text-xl font-bold text-navy"
      >
        {{ options.title }}
      </h2>
      <p
        :id="`${id}-message`"
        class="mt-2 text-sm [overflow-wrap:anywhere] text-ink-2"
      >
        {{ options.message }}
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
          <AppIcon :name="options.confirmIcon ?? 'trash'" />{{ options.confirmLabel }}
        </button>
      </form>
    </div>
  </dialog>
</template>
