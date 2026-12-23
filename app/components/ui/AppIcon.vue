<script setup lang="ts">
import type { IconName } from '~/utils/icon'

defineProps<{ name: IconName }>()
</script>

<template>
  <svg
    class="icon"
    aria-hidden="true"
    focusable="false"
  ><use :href="`#icon-${name}`" /></svg>
</template>
