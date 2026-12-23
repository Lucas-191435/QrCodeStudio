import type { QrConfig } from './qr'

/**
 * Preferências: a Aparência (Tamanho, cores e Formato) que a pessoa salvou para o formulário
 * abrir com ela. Nunca inclui o Conteúdo, que pode ter senha de Wi-Fi ou chave Pix.
 */
export type QrPreferences = Omit<QrConfig, 'data'>

/**
 * Porta da persistência das Preferências. A store depende só desta interface.
 * É assíncrona pelo mesmo motivo do HistoryRepository: um adaptador remoto entra sem mudar quem a usa.
 */
export interface PreferencesRepository {
  /** As Preferências salvas, ou null se não há nenhuma ou se o que está salvo é inválido. */
  get(): Promise<QrPreferences | null>
  save(preferences: QrPreferences): Promise<void>
  clear(): Promise<void>
}
