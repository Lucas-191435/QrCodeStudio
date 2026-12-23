<script setup lang="ts">
defineProps<{ id: string, message?: string }>()
</script>

<template>
  <p
    v-if="message"
    :id="id"
    class="flex items-start gap-1.5 text-sm font-semibold text-err"
  >
    <AppIcon
      name="alert"
      class="mt-0.5 size-4"
    />
    <span>{{ message }}</span>
  </p>
</template>
