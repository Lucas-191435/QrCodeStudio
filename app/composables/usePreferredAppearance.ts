import { type Ref, watch } from 'vue'
import type { QrPreferences } from '../../shared/types/preferences'
import { usePreferencesStore } from '../stores/preferences'
import type { QrFormState } from '../utils/qr-form'

/**
 * Leva as Preferências ao formulário. Muda só os campos da Aparência, sem trocar o objeto do
 * formulário: o Conteúdo fica, e o QrForm não recomeça a validação.
 */
export function usePreferredAppearance(form: Ref<QrFormState>) {
  const preferences = usePreferencesStore()

  /**
   * A pessoa mexeu na Aparência, ou abriu um item (o que troca o objeto), antes de a leitura terminar.
   * É `sync` e não uma comparação no fim, para contar também quem mudou um valor e voltou atrás.
   */
  let touched = false
  const stopWatching = watch(
    [form, () => form.value.size, () => form.value.color, () => form.value.bgColor, () => form.value.format],
    () => (touched = true),
    { flush: 'sync' }
  )

  function fill({ size, color, bgColor, format }: QrPreferences): void {
    Object.assign(form.value, { size: String(size), color, bgColor, format } satisfies Partial<QrFormState>)
  }

  /** Ao abrir a página, depois da hidratação. Se a pessoa já mexeu, vale o que ela escolheu. */
  async function applySaved(): Promise<void> {
    await preferences.load()
    stopWatching()
    if (preferences.saved && !touched) fill(preferences.saved)
  }

  /** Apaga as Preferências e volta o formulário ao Padrão original. */
  async function restore(): Promise<void> {
    const cleared = preferences.reset()
    fill(preferences.current)
    await cleared
  }

  return { applySaved, restore }
}
