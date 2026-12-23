<script setup lang="ts">
import type { FieldErrors, UrlFields } from '#shared/types/content'

const fields = defineModel<UrlFields>({ required: true })
defineProps<{ errors?: FieldErrors<UrlFields> }>()
</script>

<template>
  <TextField
    id="qr-url"
    v-model="fields.url"
    field="url"
    label="URL"
    inputmode="url"
    placeholder="https://supranet.com.br"
    hint="http ou https. Sem protocolo, usamos https://."
    :error="errors?.url"
  />
</template>
