<script setup lang="ts">
import type { FieldErrors, PixFields, PixKeyType } from '#shared/types/content'
import { maskAmount, maskTxid } from '#shared/utils/content/masks'
import { PIX_CITY_MAX, PIX_NAME_MAX, pixDescriptionMax, toPlainText } from '#shared/utils/content/pix'
import { checkPixKey, PIX_KEY_RULES, PIX_KEY_TYPES } from '#shared/utils/content/pix-key'

const fields = defineModel<PixFields>({ required: true })
/** O que foi digitado em cada tipo de chave, para trocar de tipo e voltar sem perder. */
const keys = defineModel<Record<PixKeyType, string>>('keys', { required: true })
const props = defineProps<{ errors?: FieldErrors<PixFields> }>()

interface KeyView {
  label: string
  placeholder: string
  success: string
  hint?: string
  inputmode?: 'numeric' | 'tel' | 'email'
}
const KEY_VIEWS: Record<PixKeyType, KeyView> = {
  cpf: { label: 'CPF', placeholder: '000.000.000-00', inputmode: 'numeric', hint: 'Só números.', success: 'CPF válido' },
  cnpj: { label: 'CNPJ', placeholder: '00.000.000/0000-00', hint: 'Números ou o novo CNPJ com letras.', success: 'CNPJ válido' },
  phone: { label: 'Celular', placeholder: '(61) 91234-5678', inputmode: 'tel', hint: 'Só números, com DDD.', success: 'Celular no formato certo' },
  email: { label: 'E-mail', placeholder: 'nome@exemplo.com.br', inputmode: 'email', success: 'E-mail no formato certo' },
  random: {
    label: 'Aleatória',
    placeholder: '123e4567-e12b-12d1-a456-426655440000',
    hint: 'Números e letras de A a F. Os hífens entram sozinhos.',
    success: 'Chave no formato certo'
  }
}
const keyView = computed(() => KEY_VIEWS[fields.value.keyType])

function selectKeyType(type: PixKeyType): void {
  keys.value[fields.value.keyType] = fields.value.key
  fields.value.keyType = type
  fields.value.key = keys.value[type]
}

/** Chave de tamanho fixo: o resultado aparece no último caractere, sem esperar a saída do campo. */
const keyCheck = computed(() => checkPixKey(fields.value.keyType, fields.value.key))
const keyError = computed(() => props.errors?.key ?? (keyCheck.value.complete ? keyCheck.value.error ?? undefined : undefined))

const descriptionMax = computed(() => pixDescriptionMax(fields.value))
/** Uma chave de e-mail muito longa não deixa espaço para a descrição. */
const noRoomForDescription = computed(() => descriptionMax.value === 0 && fields.value.description === '')
const countOf = (text: string, max: number) => ({ value: toPlainText(text).length, max })
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4.5">
    <div class="flex min-w-0 flex-col gap-1.75">
      <span
        id="qr-pix-key-type-label"
        class="field-label"
      >Tipo da chave</span>
      <div
        class="flex flex-wrap gap-1.5"
        role="group"
        aria-labelledby="qr-pix-key-type-label"
      >
        <button
          v-for="type in PIX_KEY_TYPES"
          :key="type"
          type="button"
          class="chip"
          :aria-pressed="fields.keyType === type"
          @click="selectKeyType(type)"
        >
          {{ KEY_VIEWS[type].label }}
        </button>
      </div>
    </div>

    <TextField
      id="qr-pix-key"
      v-model="fields.key"
      field="key"
      :label="`Chave Pix (${keyView.label})`"
      :placeholder="keyView.placeholder"
      :inputmode="keyView.inputmode"
      :mask="PIX_KEY_RULES[fields.keyType].mask"
      :hint="keyView.hint"
      :success="keyCheck.error ? undefined : keyView.success"
      :error="keyError"
    />

    <div class="grid grid-cols-1 items-start gap-x-3.5 gap-y-4.5 sm:grid-cols-2">
      <TextField
        id="qr-pix-name"
        v-model="fields.name"
        field="name"
        label="Nome de quem recebe"
        capitalize="words"
        :count="countOf(fields.name, PIX_NAME_MAX)"
        :error="errors?.name"
      />
      <TextField
        id="qr-pix-city"
        v-model="fields.city"
        field="city"
        label="Cidade"
        capitalize="words"
        :count="countOf(fields.city, PIX_CITY_MAX)"
        :error="errors?.city"
      />
      <TextField
        id="qr-pix-amount"
        v-model="fields.amount"
        field="amount"
        label="Valor"
        optional
        prefix="R$"
        placeholder="0,00"
        inputmode="numeric"
        :mask="maskAmount"
        hint="Vazio: quem paga escolhe."
        :error="errors?.amount"
      />
      <TextField
        id="qr-pix-txid"
        v-model="fields.txid"
        field="txid"
        label="Identificador"
        optional
        placeholder="PEDIDO123"
        :mask="maskTxid"
        hint="Só letras e números, até 25."
        :error="errors?.txid"
      />
    </div>

    <TextField
      id="qr-pix-description"
      v-model="fields.description"
      field="description"
      label="Descrição"
      optional
      capitalize="sentences"
      :disabled="noRoomForDescription"
      :placeholder="noRoomForDescription ? 'Não cabe com esta chave' : undefined"
      hint="Aparece para quem paga, sem acentos."
      :count="countOf(fields.description, descriptionMax)"
      :error="errors?.description"
    />

    <p class="flex items-start gap-2.5 rounded-xl bg-warn-soft px-3.5 py-2.75 text-sm leading-[1.4] text-warn-ink">
      <AppIcon
        name="alert"
        class="mt-px"
      />
      <span>Antes de divulgar, leia o QR Code com o app do seu banco e confira o nome que aparece.</span>
    </p>
    <PrivacyNote>Estes dados passam pelo serviço goQR.me. Se você salvar, eles também ficam no histórico deste navegador.</PrivacyNote>
  </div>
</template>
