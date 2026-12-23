<script setup lang="ts">
import type { TextFields } from '#shared/types/content'
import { utf8ByteLength } from '#shared/utils/qr-options'

const fields = defineModel<TextFields>({ required: true })
defineProps<{ error?: string }>()

const bytes = computed(() => utf8ByteLength(fields.value.text))
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.75">
    <label
      for="qr-data"
      class="field-label"
    >Texto</label>
    <textarea
      id="qr-data"
      v-model="fields.text"
      data-field="text"
      class="field-textarea"
      placeholder="Digite qualquer texto"
      :aria-invalid="!!error"
      :aria-describedby="`qr-data-hint${error ? ' qr-data-error' : ''}`"
    />
    <p
      id="qr-data-hint"
      class="flex justify-between gap-2.5 text-xs text-ink-3"
    >
      <span>Texto livre. Para links, use o tipo URL. <kbd class="rounded-md border border-b-2 border-line-strong bg-surface-2 px-1.25 font-sans text-2xs font-semibold">Ctrl</kbd> + <kbd class="rounded-md border border-b-2 border-line-strong bg-surface-2 px-1.25 font-sans text-2xs font-semibold">Enter</kbd> gera.</span>
      <ByteCounter :bytes="bytes" />
    </p>
    <FieldError
      id="qr-data-error"
      :message="error"
    />
  </div>
</template>
