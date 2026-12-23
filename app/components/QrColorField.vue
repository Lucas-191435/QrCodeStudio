<script setup lang="ts">
import type { HexColor } from '#shared/types/qr'
import type { ColorPreset } from '~/utils/qr-form'

const color = defineModel<HexColor>({ required: true })
const props = defineProps<{
  id: string
  label: string
  presets: readonly ColorPreset[]
  error?: string
}>()

const isCustom = computed(() => !props.presets.some(preset => preset.value === color.value.toLowerCase()))

function onPick(event: Event): void {
  color.value = (event.target as HTMLInputElement).value.toLowerCase() as HexColor
}
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.75">
    <span
      :id="`${id}-label`"
      class="field-label"
    >{{ label }}</span>
    <div
      class="flex flex-wrap items-center gap-1.5"
      role="group"
      :aria-labelledby="`${id}-label`"
      :aria-describedby="error ? `${id}-error` : undefined"
    >
      <button
        v-for="(preset, index) in presets"
        :id="index === 0 ? id : undefined"
        :key="preset.value"
        type="button"
        class="size-7 shrink-0 rounded-full border border-black/14 aria-pressed:shadow-selected"
        :style="{ background: preset.value }"
        :aria-pressed="color.toLowerCase() === preset.value"
        :aria-label="`${preset.label} (${preset.value.toUpperCase()})`"
        :title="preset.label"
        @click="color = preset.value"
      />
      <label
        class="relative grid size-7 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border text-ink-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand"
        :class="isCustom ? 'border-solid border-black/14 shadow-selected' : 'border-dashed border-line-strong'"
        :style="isCustom ? { background: color } : undefined"
        title="Outra cor"
      >
        <AppIcon
          v-if="!isCustom"
          name="plus"
          class="size-4"
        />
        <input
          type="color"
          class="absolute -inset-2 size-11.5 cursor-pointer opacity-0"
          :value="color"
          :aria-label="`${label}: escolher outra cor`"
          @input="onPick"
        >
      </label>
    </div>
    <span class="font-mono text-xs text-ink-3">{{ color.toUpperCase() }}</span>
    <FieldError
      :id="`${id}-error`"
      :message="error"
    />
  </div>
</template>
