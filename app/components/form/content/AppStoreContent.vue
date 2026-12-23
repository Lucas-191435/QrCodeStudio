<script setup lang="ts">
import type { AppStoreFields, FieldErrors } from '#shared/types/content'

const fields = defineModel<AppStoreFields>({ required: true })
defineProps<{ errors?: FieldErrors<AppStoreFields> }>()
</script>

<template>
  <TextField
    id="qr-app-store-url"
    v-model="fields.url"
    field="url"
    label="Link do app"
    inputmode="url"
    placeholder="https://apps.apple.com/br/app/…"
    hint="Da App Store ou do Google Play. Cada QR Code abre uma loja só."
    :error="errors?.url"
  />
</template>
