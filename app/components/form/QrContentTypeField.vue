<script setup lang="ts">
import type { ContentType } from '#shared/types/content'
import { CONTENT_CODECS } from '#shared/utils/content'

const type = defineModel<ContentType>({ required: true })

const id = 'qr-content-type'
const TYPES = Object.keys(CONTENT_CODECS) as ContentType[]
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.75">
    <span
      :id="`${id}-label`"
      class="field-label"
    >Tipo de conteúdo</span>
    <div
      class="flex flex-wrap items-center gap-1.5"
      role="group"
      :aria-labelledby="`${id}-label`"
    >
      <button
        v-for="option in TYPES"
        :key="option"
        type="button"
        class="chip pl-3"
        :aria-pressed="type === option"
        @click="type = option"
      >
        <AppIcon
          :name="CONTENT_ICONS[option]"
          class="size-4"
        />{{ CONTENT_CODECS[option].label }}
      </button>
    </div>
  </div>
</template>
