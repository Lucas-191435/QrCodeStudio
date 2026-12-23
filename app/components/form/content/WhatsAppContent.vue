<script setup lang="ts">
import type { FieldErrors, WhatsAppFields } from '#shared/types/content'
import { maskPhone } from '#shared/utils/content/masks'

const fields = defineModel<WhatsAppFields>({ required: true })
defineProps<{ errors?: FieldErrors<WhatsAppFields> }>()
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4.5">
    <TextField
      id="qr-whatsapp-phone"
      v-model="fields.phone"
      field="phone"
      label="Número do WhatsApp"
      inputmode="tel"
      placeholder="(61) 91234-5678"
      hint="Só números, com DDD. Fora do Brasil, comece com +."
      :mask="maskPhone"
      :error="errors?.phone"
    />
    <div class="flex min-w-0 flex-col gap-1.75">
      <label
        for="qr-whatsapp-message"
        class="field-label"
      >Mensagem <span class="font-normal text-ink-3">(opcional)</span></label>
      <textarea
        id="qr-whatsapp-message"
        v-model="fields.message"
        data-field="message"
        class="field-textarea"
        placeholder="Olá! Vi o QR Code e quero saber mais."
        aria-describedby="qr-whatsapp-message-hint"
      />
      <p
        id="qr-whatsapp-message-hint"
        class="text-xs text-ink-3"
      >
        Aparece já escrita na conversa. Quem lê o QR Code ainda precisa enviar.
      </p>
    </div>
    <PrivacyNote>O número e a mensagem passam pelo serviço goQR.me. Se você salvar, eles também ficam no histórico deste navegador.</PrivacyNote>
  </div>
</template>
