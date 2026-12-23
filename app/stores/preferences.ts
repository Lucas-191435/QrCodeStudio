import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { PreferencesRepository, QrPreferences } from '../../shared/types/preferences'
import { ORIGINAL_PREFERENCES, samePreferences } from '../../shared/utils/preferences'

const SAVE_ERROR = 'Não foi possível salvar as preferências neste navegador. Elas valem só até você recarregar ou fechar esta aba.'
const RESET_ERROR = 'O padrão original foi restaurado só nesta aba. As preferências antigas podem voltar quando você recarregar.'

/**
 * Preferências do usuário. Depende só da interface PreferencesRepository: quem escolhe o
 * adaptador é o plugin `preferences.client.ts`. Como o armazenamento só existe no navegador,
 * `load()` roda depois da hidratação.
 */
export const usePreferencesStore = defineStore('preferences', () => {
  /** As Preferências salvas, ou null se vale o Padrão original. */
  const saved = ref<QrPreferences | null>(null)
  /** Mensagem da última falha de gravação, ou null. A mudança continua valendo em memória. */
  const saveError = ref<string | null>(null)
  /** O padrão em vigor. */
  const current = computed<QrPreferences>(() => saved.value ?? ORIGINAL_PREFERENCES)

  let repository: PreferencesRepository | null = null
  /**
   * O que está em memória já vale mais que o armazenamento: já houve uma leitura ou uma gravação.
   * Sem isso, montar a página de novo perderia as Preferências que não puderam ser gravadas.
   */
  let settled = false

  function connect(next: PreferencesRepository): void {
    repository = next
  }

  async function load(): Promise<void> {
    if (!repository || settled) return
    const found = await repository.get()
    // Uma gravação feita durante a leitura vence o resultado dela.
    if (settled) return
    settled = true
    saved.value = found
  }

  /** Aplica em memória e grava pelo repositório; se a gravação falhar, só avisa. */
  async function persist(
    next: QrPreferences | null,
    write: (repo: PreferencesRepository) => Promise<void>,
    errorMessage: string
  ): Promise<void> {
    settled = true
    saved.value = next
    saveError.value = null
    if (!repository) return
    try {
      await write(repository)
    }
    catch {
      saveError.value = errorMessage
    }
  }

  /** Volta ao Padrão original. */
  function reset(): Promise<void> {
    return persist(null, repo => repo.clear(), RESET_ERROR)
  }

  /** Salva as Preferências. Valores iguais ao Padrão original equivalem a não ter Preferências. */
  function save(preferences: QrPreferences): Promise<void> {
    if (samePreferences(preferences, ORIGINAL_PREFERENCES)) return reset()
    return persist({ ...preferences }, repo => repo.save(preferences), SAVE_ERROR)
  }

  return { saved, saveError, current, connect, load, save, reset }
})
