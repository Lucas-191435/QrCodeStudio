<script setup lang="ts">
import type { QrPreferences } from '#shared/types/preferences'
import { samePreferences } from '#shared/utils/preferences'

const props = defineProps<{
  /** A Aparência do formulário, ou null se algum campo dela é inválido. */
  appearance: QrPreferences | null
  /** O padrão em vigor. */
  current: QrPreferences
  /** Há Preferências salvas para restaurar. */
  hasSaved: boolean
}>()
const emit = defineEmits<{ save: [preferences: QrPreferences], restore: [] }>()

const invalid = computed(() => props.appearance === null)
/** Por que "Usar como padrão" está bloqueado, ou null se pode salvar. */
const block = computed(() => {
  if (!props.appearance) return 'Corrija o tamanho e as cores para usar como padrão.'
  return samePreferences(props.appearance, props.current) ? 'Estes valores já são o padrão.' : null
})

const saveButton = useTemplateRef<HTMLButtonElement>('saveButton')

/** Bloqueado com aria-disabled, e não disabled: continua focável, e o leitor de tela lê o motivo. */
function onSave(): void {
  if (props.appearance && !block.value) emit('save', props.appearance)
}

/** O botão clicado some ao restaurar: o foco vai para o vizinho, que fica. */
function onRestore(): void {
  saveButton.value?.focus()
  emit('restore')
}
</script>

<template>
  <div
    class="-mt-2 -ml-3.5 flex flex-wrap items-center gap-x-1 gap-y-0.5"
    role="group"
    aria-label="Preferências"
  >
    <button
      ref="saveButton"
      class="btn btn-sm btn-ghost aria-disabled:cursor-not-allowed aria-disabled:opacity-55"
      type="button"
      :aria-disabled="!!block"
      :aria-describedby="block ? 'qr-preferences-hint' : undefined"
      @click="onSave"
    >
      Usar como padrão
    </button>
    <button
      v-if="hasSaved"
      class="btn btn-sm btn-ghost"
      type="button"
      @click="onRestore"
    >
      Restaurar padrão original
    </button>
    <!-- Sem mudanças é o estado normal da página: a dica visível seria ruído. -->
    <p
      v-if="block"
      id="qr-preferences-hint"
      :class="invalid ? 'w-full px-3.5 text-xs text-ink-3' : 'sr-only'"
    >
      {{ block }}
    </p>
  </div>
</template>
