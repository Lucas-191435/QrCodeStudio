import type { PixKeyType } from '../../types/content'
import { isValidCnpj, isValidCpf } from './documents'
import { isEmail } from './email'
import { type Mask, maskCnpj, maskCpf, maskEmail, maskMobile, maskUuid, onlyDigits } from './masks'
import { missingMessage, mobileError } from './phone'

/** Limite do Banco Central para a chave de e-mail. */
const EMAIL_MAX = 77
const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/

interface PixKeyRules {
  mask: Mask
  /** Como a chave vai no BR Code. */
  normalize(text: string): string
  /** Por que a chave normalizada não vale, ou null. "Válida" é bem formada: a app não consulta o Banco Central. */
  error(key: string): string | null
  /** Tamanho da chave normalizada completa; null se varia. */
  length: number | null
}

export const PIX_KEY_RULES: Record<PixKeyType, PixKeyRules> = {
  cpf: {
    mask: maskCpf,
    normalize: onlyDigits,
    length: 11,
    error(key) {
      if (key.length < 11) return missingMessage('O CPF', 11, 'números', key.length)
      return isValidCpf(key) ? null : 'Este CPF não é válido. Confira os números.'
    }
  },
  cnpj: {
    mask: maskCnpj,
    normalize: text => text.toUpperCase().replace(/[^A-Z\d]/g, ''),
    length: 14,
    error(key) {
      if (key.length < 14) return missingMessage('O CNPJ', 14, 'caracteres', key.length)
      return isValidCnpj(key) ? null : 'Este CNPJ não é válido. Confira os caracteres.'
    }
  },
  phone: {
    mask: maskMobile,
    normalize: text => `+55${onlyDigits(text)}`,
    length: 14,
    error: key => mobileError(key.slice(3))
  },
  email: {
    mask: maskEmail,
    normalize: text => text.trim().toLowerCase(),
    length: null,
    error(key) {
      if (!isEmail(key)) return 'Digite um e-mail válido, por exemplo nome@exemplo.com.br.'
      return key.length > EMAIL_MAX ? `O e-mail pode ter até ${EMAIL_MAX} caracteres.` : null
    }
  },
  random: {
    mask: maskUuid,
    normalize: text => text.trim().toLowerCase(),
    length: 36,
    error(key) {
      const { length } = key.replace(/-/g, '')
      if (length < 32) return missingMessage('A chave aleatória', 32, 'caracteres', length)
      return UUID.test(key) ? null : 'Esta chave aleatória não é válida. Confira os caracteres.'
    }
  }
}

export const PIX_KEY_TYPES = Object.keys(PIX_KEY_RULES) as PixKeyType[]

/**
 * O estado da chave enquanto a pessoa digita: `complete` quando entrou o último caractere de uma chave
 * de tamanho fixo, para o resultado aparecer sem ela sair do campo.
 */
export function checkPixKey(type: PixKeyType, text: string): { error: string | null, complete: boolean } {
  if (text.trim() === '') return { error: 'Preencha a chave Pix.', complete: false }
  const rules = PIX_KEY_RULES[type]
  const key = rules.normalize(text)
  return { error: rules.error(key), complete: rules.length !== null && key.length >= rules.length }
}
