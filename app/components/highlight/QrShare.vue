<script setup lang="ts">
import type { QrConfig } from '#shared/types/qr'
import { buildShareLink, shareBlock } from '#shared/utils/share-link'

/**
 * As ações do QR Code em Destaque: "Compartilhar" e, no slot, as outras. Só aparece com um QR Code
 * gerado, o que só acontece no navegador: por isso pode ler `window` direto.
 */
const props = defineProps<{ config: QrConfig }>()

const { share } = useShareLink()
const toast = useToast()

const link = computed(() => buildShareLink(props.config, window.location.origin))
const block = computed(() => shareBlock(props.config, window.location.origin))

/** O navegador não deixou copiar: o link aparece num campo. */
const manual = ref(false)
const field = useTemplateRef<HTMLInputElement>('field')
watch(link, () => (manual.value = false))

/** Bloqueado com aria-disabled, e não disabled: continua focável, e o leitor de tela lê o motivo. */
async function onShare(): Promise<void> {
  if (block.value) return
  const outcome = await share(link.value)
  if (outcome === 'dismissed') return
  manual.value = outcome === 'manual'
  if (outcome === 'copied') toast.success('Link copiado.')
  if (outcome !== 'manual') return
  toast.info('Copie o link abaixo.')
  await nextTick()
  field.value?.focus()
  field.value?.select()
}
</script>

<template>
  <div class="flex flex-col gap-2.5">
    <div class="flex flex-wrap justify-end gap-2">
      <slot />
      <button
        class="btn btn-secondary max-sm:basis-full aria-disabled:cursor-not-allowed aria-disabled:opacity-55 aria-disabled:hover:border-line-strong"
        type="button"
        :aria-disabled="!!block"
        aria-describedby="qr-share-hint"
        @click="onShare"
      >
        <AppIcon name="share" />Compartilhar
      </button>
    </div>
    <p
      id="qr-share-hint"
      class="flex items-start gap-2 text-xs text-ink-3 sm:justify-end"
    >
      <AppIcon
        :name="block ? 'alert' : 'shield'"
        class="mt-px size-4"
      />
      <span>{{ block ?? 'Quem tiver o link verá este conteúdo.' }}</span>
    </p>
    <div
      v-if="manual"
      class="flex flex-col gap-1.75"
    >
      <label
        class="field-label"
        for="qr-share-link"
      >Link do QR Code</label>
      <input
        id="qr-share-link"
        ref="field"
        class="h-11 w-full min-w-0 rounded-xl border border-line-strong bg-surface px-3.5 font-mono text-xs"
        readonly
        :value="link"
      >
    </div>
  </div>
</template>
