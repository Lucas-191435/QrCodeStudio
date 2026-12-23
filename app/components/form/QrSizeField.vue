<script setup lang="ts">
import { QR_SIZE } from '#shared/utils/qr-options'

const size = defineModel<string>({ required: true })
defineProps<{ error?: string }>()

const id = 'qr-size'

function onCustomInput(event: Event): void {
  const input = event.target as HTMLInputElement
  // Só dígitos: o campo é de pixels inteiros.
  const digits = input.value.replace(/\D/g, '').slice(0, 4)
  input.value = digits
  size.value = digits
}
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.75">
    <span
      :id="`${id}-label`"
      class="field-label"
    >Tamanho</span>
    <div
      class="flex flex-wrap items-center gap-1.5"
      role="group"
      :aria-labelledby="`${id}-label`"
    >
      <button
        v-for="preset in SIZE_PRESETS"
        :key="preset"
        type="button"
        class="inline-flex h-9 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm font-semibold text-ink-2 tabular-nums hover:not-aria-pressed:border-navy hover:not-aria-pressed:text-navy aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white"
        :aria-pressed="size === String(preset)"
        @click="size = String(preset)"
      >
        {{ preset }}
      </button>
      <label
        class="inline-flex h-9 items-center overflow-hidden rounded-full border bg-surface focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/18"
        :class="error ? 'border-err' : 'border-line-strong'"
      >
        <span class="sr-only">Tamanho personalizado, de {{ QR_SIZE.min }} a {{ QR_SIZE.max }} pixels</span>
        <input
          :id="id"
          :value="size"
          class="h-full w-16 bg-transparent pr-1 pl-3.5 font-semibold tabular-nums outline-none"
          inputmode="numeric"
          autocomplete="off"
          :aria-invalid="!!error"
          :aria-describedby="error ? `${id}-error` : undefined"
          @input="onCustomInput"
        >
        <span
          class="pr-3 pl-0.5 text-sm font-semibold text-ink-3"
          aria-hidden="true"
        >px</span>
      </label>
    </div>
    <FieldError
      :id="`${id}-error`"
      :message="error"
    />
  </div>
</template>
