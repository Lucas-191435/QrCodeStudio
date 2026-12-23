<script setup lang="ts">
import { QR_DATA_MAX_BYTES } from '#shared/utils/qr-options'

defineProps<{ bytes: number }>()

const format = (n: number): string => n.toLocaleString('pt-BR')
</script>

<template>
  <!-- Amarelo acima de 90% do limite, vermelho acima do limite. -->
  <span
    class="font-semibold whitespace-nowrap tabular-nums"
    :class="bytes > QR_DATA_MAX_BYTES ? 'text-err' : bytes > QR_DATA_MAX_BYTES * 0.9 ? 'text-warn' : ''"
  >{{ format(bytes) }} / {{ format(QR_DATA_MAX_BYTES) }} bytes</span>
</template>
