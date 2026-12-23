<script setup lang="ts">
import { applyMask, type Mask } from '#shared/utils/content/masks'

/** Campo de uma linha com rótulo, dica e erro. O slot `action` põe um botão dentro do campo, à direita. */
const value = defineModel<string>({ required: true })
const props = defineProps<{
  id: string
  label: string
  /** Nome do campo no formulário (`data-field`), para saber qual deles perdeu o foco. */
  field: string
  type?: 'text' | 'password'
  inputmode?: 'text' | 'url' | 'numeric' | 'tel' | 'email' | 'decimal'
  placeholder?: string
  /** Texto fixo dentro do campo, à esquerda, como "R$". */
  prefix?: string
  hint?: string
  error?: string
  /** Confirmação de que o valor está certo. Fica no lugar da dica. */
  success?: string
  optional?: boolean
  disabled?: boolean
  /** Contador de caracteres. O excesso é permitido e acusado como erro, nunca cortado em silêncio. */
  count?: { value: number, max: number }
  /** Ignora o que o campo não aceita e põe a pontuação, ao digitar e ao colar. */
  mask?: Mask
  /** Nomes de pessoas e lugares ganham maiúscula no teclado do celular; o resto, não. */
  capitalize?: 'words' | 'sentences'
}>()
defineSlots<{ action?: () => unknown }>()

/**
 * Roda antes do v-model (fase de captura), que então lê o valor já com a máscara. Durante uma composição
 * (teclado do celular, IME) espera: mexer no texto nessa hora o duplicaria. O v-model avisa quando ela termina.
 */
function onInput(event: Event): void {
  if (!props.mask || (event as InputEvent).isComposing) return
  const input = event.target as HTMLInputElement
  const masked = applyMask(props.mask, input.value, input.selectionStart ?? input.value.length)
  if (masked.value === input.value) return
  input.value = masked.value
  input.setSelectionRange(masked.caret, masked.caret)
}

const describedBy = computed(() => [
  props.success ? `${props.id}-success` : (props.hint || props.count) && `${props.id}-hint`,
  props.error && `${props.id}-error`
].filter(Boolean).join(' ') || undefined)
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.75">
    <label
      :for="id"
      class="field-label"
    >{{ label }}<span
      v-if="optional"
      class="ml-1.5 text-xs font-normal text-ink-3"
    >opcional</span></label>
    <div class="relative">
      <span
        v-if="prefix"
        class="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-semibold text-ink-3"
        aria-hidden="true"
      >{{ prefix }}</span>
      <!-- v-model, e não :value, que gravaria a senha como atributo no HTML. -->
      <input
        :id="id"
        v-model="value"
        :type="type ?? 'text'"
        :inputmode="inputmode"
        :data-field="field"
        class="h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 transition-[border-color,box-shadow] duration-150 placeholder:text-ink-3 focus:border-brand focus:ring-4 focus:ring-brand/18 focus:outline-none disabled:cursor-not-allowed disabled:bg-sunken aria-invalid:border-err"
        :class="{ 'pr-11': $slots.action, 'pl-10.5': prefix }"
        :placeholder="placeholder"
        :disabled="disabled"
        autocomplete="off"
        :autocapitalize="capitalize ?? 'none'"
        :autocorrect="capitalize ? undefined : 'off'"
        spellcheck="false"
        :aria-invalid="!!error"
        :aria-describedby="describedBy"
        @input.capture="onInput"
      >
      <div
        v-if="$slots.action"
        class="absolute inset-y-0 right-1.5 flex items-center"
      >
        <slot name="action" />
      </div>
    </div>
    <p
      v-if="success"
      :id="`${id}-success`"
      class="flex items-start gap-1.5 text-sm font-semibold text-ok"
      role="status"
    >
      <AppIcon
        name="check"
        class="mt-0.5 size-4"
      />
      <span>{{ success }}</span>
    </p>
    <p
      v-else-if="hint || count"
      :id="`${id}-hint`"
      class="flex justify-between gap-2.5 text-xs text-ink-3"
    >
      <span>{{ hint }}</span>
      <span
        v-if="count"
        class="font-semibold whitespace-nowrap tabular-nums"
        :class="count.value > count.max ? 'text-err' : ''"
      >{{ count.value }} / {{ count.max }}</span>
    </p>
    <FieldError
      :id="`${id}-error`"
      :message="error"
    />
  </div>
</template>
