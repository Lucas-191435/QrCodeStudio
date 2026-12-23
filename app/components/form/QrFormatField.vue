<script setup lang="ts">
import type { QrFormat } from '#shared/types/qr'

const format = defineModel<QrFormat>({ required: true })
defineProps<{ error?: string }>()

const id = 'qr-format'
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.75">
    <span
      :id="`${id}-label`"
      class="field-label"
    >Formato</span>
    <div
      class="flex gap-1 rounded-full bg-sunken p-1"
      role="group"
      :aria-labelledby="`${id}-label`"
    >
      <button
        v-for="(option, index) in FORMAT_OPTIONS"
        :id="index === 0 ? id : undefined"
        :key="option.value"
        type="button"
        class="min-h-9 flex-1 rounded-full text-sm leading-tight font-semibold text-ink-2 aria-pressed:bg-surface aria-pressed:text-navy aria-pressed:shadow-soft"
        :aria-pressed="format === option.value"
        @click="format = option.value"
      >
        {{ option.label }}<small class="block text-2xs font-semibold text-ink-3">{{ option.hint }}</small>
      </button>
    </div>
    <FieldError
      :id="`${id}-error`"
      :message="error"
    />
  </div>
</template>
