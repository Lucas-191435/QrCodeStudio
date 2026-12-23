import type { QrPreferences } from '../types/preferences'
import type { QrConfigInput } from '../types/qr'
import { DEFAULT_QR_CONFIG, validateQrConfig } from './qr-options'

/** Fica só com os campos da Aparência: um Conteúdo que venha junto nunca é guardado. */
function pickPreferences({ size, color, bgColor, format }: QrPreferences): QrPreferences {
  return { size, color, bgColor, format }
}

/** Padrão original: a Aparência do formulário quando não há Preferências salvas. */
export const ORIGINAL_PREFERENCES: Readonly<QrPreferences> = pickPreferences(DEFAULT_QR_CONFIG)

/** Valida e normaliza a Aparência com as regras da Configuração. Devolve null se algum campo é inválido. */
export function validatePreferences(input: QrConfigInput): QrPreferences | null {
  // Um texto qualquer no lugar do Conteúdo deixa validar só os outros campos.
  const validation = validateQrConfig({ ...input, data: '-' })
  return validation.ok ? pickPreferences(validation.config) : null
}

export function samePreferences(a: QrPreferences, b: QrPreferences): boolean {
  return a.size === b.size && a.color === b.color && a.bgColor === b.bgColor && a.format === b.format
}

/** Versão do formato salvo; versão desconhecida é ignorada. */
export const PREFERENCES_STORAGE_VERSION = 1

/** Lê as Preferências salvas sem nunca lançar erro: qualquer coisa inválida vira null. */
export function parseStoredPreferences(raw: string | null): QrPreferences | null {
  if (!raw) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  }
  catch {
    return null
  }
  if (typeof parsed !== 'object' || parsed === null) return null
  const { version, preferences } = parsed as Record<string, unknown>
  if (version !== PREFERENCES_STORAGE_VERSION || typeof preferences !== 'object' || preferences === null) return null
  return validatePreferences(preferences as QrConfigInput)
}

export function serializePreferences(preferences: QrPreferences): string {
  return JSON.stringify({ version: PREFERENCES_STORAGE_VERSION, preferences: pickPreferences(preferences) })
}
