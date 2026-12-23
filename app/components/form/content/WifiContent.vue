<script setup lang="ts">
import type { FieldErrors, WifiFields, WifiSecurity } from '#shared/types/content'

const fields = defineModel<WifiFields>({ required: true })
defineProps<{ errors?: FieldErrors<WifiFields> }>()

const SECURITY_OPTIONS: readonly { value: WifiSecurity, label: string }[] = [
  { value: 'WPA', label: 'WPA/WPA2' },
  { value: 'WEP', label: 'WEP' },
  { value: 'nopass', label: 'Aberta' }
]

/** Começa oculta, e volta a ficar oculta quando outro item é aberto no formulário. */
const showPassword = ref(false)
watch(fields, () => (showPassword.value = false))
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4.5">
    <TextField
      id="qr-ssid"
      v-model="fields.ssid"
      field="ssid"
      label="Nome da rede"
      placeholder="Como aparece na lista de redes"
      :error="errors?.ssid"
    />

    <div class="flex min-w-0 flex-col gap-1.75">
      <span
        id="qr-security-label"
        class="field-label"
      >Segurança</span>
      <div
        class="flex gap-1 rounded-full bg-sunken p-1"
        role="group"
        aria-labelledby="qr-security-label"
      >
        <button
          v-for="option in SECURITY_OPTIONS"
          :key="option.value"
          type="button"
          class="min-h-9 flex-1 rounded-full text-sm leading-tight font-semibold text-ink-2 aria-pressed:bg-surface aria-pressed:text-navy aria-pressed:shadow-soft"
          :aria-pressed="fields.security === option.value"
          @click="fields.security = option.value"
        >
          {{ option.label }}
        </button>
      </div>
    </div>

    <TextField
      v-if="fields.security !== 'nopass'"
      id="qr-password"
      v-model="fields.password"
      field="password"
      label="Senha"
      :type="showPassword ? 'text' : 'password'"
      :error="errors?.password"
    >
      <template #action>
        <!-- mousedown.prevent: clicar aqui não tira o foco do campo, e a senha pela metade não acusa erro. -->
        <button
          type="button"
          class="btn-icon"
          aria-label="Mostrar senha"
          title="Mostrar senha"
          :aria-pressed="showPassword"
          @mousedown.prevent
          @click="showPassword = !showPassword"
        >
          <AppIcon :name="showPassword ? 'eye-off' : 'eye'" />
        </button>
      </template>
    </TextField>

    <label class="flex cursor-pointer items-start gap-2.5">
      <input
        v-model="fields.hidden"
        type="checkbox"
        class="mt-0.5 size-4.5 shrink-0 accent-navy"
        aria-describedby="qr-hidden-hint"
      >
      <span class="text-sm">
        <b class="font-bold text-navy">Rede oculta</b>
        <small
          id="qr-hidden-hint"
          class="block text-xs text-ink-3"
        >Alguns celulares não conectam a redes ocultas pelo QR Code.</small>
      </span>
    </label>

    <PrivacyNote>A senha vai no QR Code e passa pelo serviço goQR.me. Se você salvar, ela também fica no histórico deste navegador.</PrivacyNote>
  </div>
</template>
