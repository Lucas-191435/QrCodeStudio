<script setup lang="ts">
import type { HistoryItem } from '#shared/types/history'
import { summarizeContent, summaryText } from '#shared/utils/content'
import { buildThumbnailUrl } from '#shared/utils/qr-url'

const props = defineProps<{
  item: HistoryItem
  /** É o QR Code que está no Destaque agora. */
  current: boolean
  /** Está aberto no formulário em modo de Edição. */
  editing: boolean
  /** Instante de referência para o "há N min", atualizado pelo QrHistory. */
  now: number
}>()
defineEmits<{ select: [item: HistoryItem], edit: [item: HistoryItem], remove: [item: HistoryItem] }>()

/** A miniatura não carregou. Outra Configuração é outra imagem: tenta de novo. */
const thumbnailFailed = ref(false)
watch(() => buildThumbnailUrl(props.item.config), () => (thumbnailFailed.value = false))

const fullSummary = computed(() => summaryText(props.item.content))
/** No cartão o ícone faz o papel do nome do tipo ('Wi-Fi: '), que fica só para leitor de tela: o espaço é curto. */
const card = computed(() => {
  const { text } = summarizeContent(props.item.content)
  return { text, prefix: fullSummary.value === text ? '' : fullSummary.value.slice(0, -text.length) }
})
const formatLabel = computed(() => FORMAT_OPTIONS.find(option => option.value === props.item.config.format)?.label ?? '')
</script>

<template>
  <!-- Cartão com três botões irmãos: reexibir (área principal), editar e excluir. -->
  <div
    class="flex min-w-0 items-center rounded-xl border transition-[border-color,box-shadow,translate] duration-150"
    :class="[
      current ? 'border-brand bg-brand-soft/55' : 'border-line bg-surface hover:-translate-y-px hover:border-line-strong hover:shadow-raised',
      editing ? 'ring-2 ring-navy ring-offset-2 ring-offset-surface' : ''
    ]"
    :data-history-id="item.id"
  >
    <button
      type="button"
      class="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-2.5 pr-1 pl-2.5 text-left"
      data-role="select"
      :aria-current="current"
      @click="$emit('select', item)"
    >
      <!-- Miniatura que falhou (ex.: limite de requisições): um marcador no lugar da imagem quebrada.
           Só volta a ser pedida no próximo F5. -->
      <span
        v-if="thumbnailFailed"
        class="grid size-15 shrink-0 place-items-center rounded-[10px] border border-dashed border-line-strong bg-surface-2 text-ink-3"
        title="Miniatura indisponível agora"
      >
        <AppIcon name="alert" />
      </span>
      <img
        v-else
        :src="buildThumbnailUrl(item.config)"
        alt=""
        width="60"
        height="60"
        loading="lazy"
        decoding="async"
        class="size-15 shrink-0 rounded-[10px] border border-line bg-white object-contain"
        @error="thumbnailFailed = true"
      >
      <span class="flex min-w-0 flex-1 flex-col gap-0.75">
        <span class="flex min-w-0 items-center gap-1.5">
          <AppIcon
            :name="CONTENT_ICONS[item.content.type]"
            class="size-3.5 shrink-0 text-ink-3"
          />
          <b class="truncate text-sm font-semibold text-ink"><span class="sr-only">Carregar: {{ card.prefix }}</span>{{ card.text }}</b>
        </span>
        <small class="flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
          <span
            v-if="editing"
            class="rounded-full bg-navy px-2 text-2xs leading-4.5 font-bold text-white"
          >Em edição</span>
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
    <div class="flex shrink-0 flex-col gap-0.5 py-1.5 pr-1.5">
      <button
        type="button"
        class="btn-icon"
        data-role="edit"
        :aria-label="`Editar o QR Code de: ${fullSummary}`"
        title="Editar"
        @click="$emit('edit', item)"
      >
        <AppIcon
          name="edit"
          class="size-4"
        />
      </button>
      <button
        type="button"
        class="btn-icon hover:bg-err-soft hover:text-err"
        data-role="remove"
        :aria-label="`Excluir o QR Code de: ${fullSummary}`"
        title="Excluir"
        @click="$emit('remove', item)"
      >
        <AppIcon
          name="trash"
          class="size-4"
        />
      </button>
    </div>
  </div>
</template>
