<script setup lang="ts">
import type { HistoryItem } from '#shared/types/history'
import { buildThumbnailUrl } from '#shared/utils/qr-url'

const props = defineProps<{
  item: HistoryItem
  /** É o QR Code que está no Destaque agora. */
  current: boolean
  /** Instante de referência para o "há N min", atualizado pelo QrHistory. */
  now: number
}>()
defineEmits<{ select: [item: HistoryItem] }>()

const formatLabel = computed(() => FORMAT_OPTIONS.find(option => option.value === props.item.config.format)?.label ?? '')
</script>

<template>
  <button
    type="button"
    class="flex w-full min-w-0 items-center gap-3 rounded-xl border border-line bg-surface py-2.5 pr-3 pl-2.5 text-left transition-[border-color,box-shadow,translate] duration-150 hover:-translate-y-px hover:border-line-strong hover:shadow-raised aria-[current=true]:border-brand aria-[current=true]:bg-brand-soft/55"
    :aria-current="current"
    @click="$emit('select', item)"
  >
    <img
      :src="buildThumbnailUrl(item.config)"
      alt=""
      width="60"
      height="60"
      loading="lazy"
      decoding="async"
      class="size-15 shrink-0 rounded-[10px] border border-line bg-white object-contain"
    >
    <span class="flex min-w-0 flex-1 flex-col gap-0.75">
      <b class="truncate text-sm font-semibold text-ink"><span class="sr-only">Carregar: </span>{{ item.config.data }}</b>
      <small class="flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
        <span>{{ item.config.size }} px</span>
        <i
          class="size-0.75 rounded-full bg-current"
          aria-hidden="true"
        />
        <span>{{ formatLabel }}</span>
        <i
          class="size-0.75 rounded-full bg-current"
          aria-hidden="true"
        />
        <time :datetime="item.createdAt">{{ formatRelativeTime(item.createdAt, now) }}</time>
      </small>
    </span>
  </button>
</template>
