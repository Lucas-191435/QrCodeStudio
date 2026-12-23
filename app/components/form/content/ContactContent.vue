<script setup lang="ts">
import type { ContactFields, FieldErrors } from '#shared/types/content'
import { maskEmail, maskPhone } from '#shared/utils/content/masks'

const fields = defineModel<ContactFields>({ required: true })
defineProps<{ errors?: FieldErrors<ContactFields> }>()
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4.5">
    <div class="grid grid-cols-1 items-start gap-x-3.5 gap-y-4.5 sm:grid-cols-2">
      <TextField
        id="qr-contact-first-name"
        v-model="fields.firstName"
        field="firstName"
        label="Nome"
        capitalize="words"
        :error="errors?.firstName"
      />
      <TextField
        id="qr-contact-last-name"
        v-model="fields.lastName"
        field="lastName"
        label="Sobrenome"
        optional
        capitalize="words"
        :error="errors?.lastName"
      />
    </div>

    <div class="flex min-w-0 flex-col gap-4.5">
      <p class="-mb-2 text-xs text-ink-3">
        Preencha pelo menos um: telefone, e-mail ou site.
      </p>
      <TextField
        id="qr-contact-phone"
        v-model="fields.phone"
        field="phone"
        label="Telefone"
        inputmode="tel"
        placeholder="(61) 91234-5678"
        hint="Só números, com DDD. Fora do Brasil, comece com +."
        :mask="maskPhone"
        :error="errors?.phone"
      />
      <TextField
        id="qr-contact-email"
        v-model="fields.email"
        field="email"
        label="E-mail"
        inputmode="email"
        placeholder="nome@exemplo.com"
        :mask="maskEmail"
        :error="errors?.email"
      />
      <TextField
        id="qr-contact-website"
        v-model="fields.website"
        field="website"
        label="Site"
        inputmode="url"
        placeholder="exemplo.com.br"
        :error="errors?.website"
      />
    </div>

    <div class="grid grid-cols-1 items-start gap-x-3.5 gap-y-4.5 sm:grid-cols-2">
      <TextField
        id="qr-contact-company"
        v-model="fields.company"
        field="company"
        label="Empresa"
        optional
        capitalize="words"
        :error="errors?.company"
      />
      <TextField
        id="qr-contact-job-title"
        v-model="fields.jobTitle"
        field="jobTitle"
        label="Cargo"
        optional
        capitalize="words"
        :error="errors?.jobTitle"
      />
    </div>

    <PrivacyNote>Estes dados passam pelo serviço goQR.me. Se você salvar, eles também ficam no histórico deste navegador.</PrivacyNote>
  </div>
</template>
