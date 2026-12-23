import { onlyDigits } from './masks'

/** Os DDDs em uso no Brasil. */
const AREA_CODES = new Set((
  '11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 '
  + '61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'
).split(' '))

/** Por que os números não são um celular brasileiro com DDD, ou null se são. */
export function mobileError(digits: string): string | null {
  const areaCode = digits.slice(0, 2)
  if (areaCode.length === 2 && !AREA_CODES.has(areaCode)) return `O DDD ${areaCode} não existe.`
  if (digits.length > 2 && digits[2] !== '9') return 'O celular começa com 9 depois do DDD.'
  if (digits.length < 11) return missingMessage('O celular com DDD', 11, 'números', digits.length)
  return digits.length > 11 ? 'O celular com DDD tem 11 números.' : null
}

/**
 * Por que o texto não é um telefone, ou null se é. Com `+`, vale o número de qualquer país. Sem ele,
 * é do Brasil: 10 números (fixo) ou 11 (celular), com DDD.
 */
export function phoneError(text: string): string | null {
  const digits = onlyDigits(text)
  if (text.startsWith('+')) {
    return digits.length >= 8 && digits.length <= 15
      ? null
      : 'Digite o número com o código do país, por exemplo +1 202 555 0100.'
  }
  if (digits.length === 11) return mobileError(digits)
  const areaCode = digits.slice(0, 2)
  if (areaCode.length === 2 && !AREA_CODES.has(areaCode)) return `O DDD ${areaCode} não existe.`
  return digits.length === 10 ? null : 'Digite o telefone completo, com DDD.'
}

/** "(61) 3234-5678" vira "+556132345678". */
export function normalizePhone(text: string): string {
  return `${text.startsWith('+') ? '+' : '+55'}${onlyDigits(text)}`
}

/** "O CPF tem 11 números. Faltam 7." */
export function missingMessage(what: string, total: number, unit: string, length: number): string {
  const missing = total - length
  return `${what} tem ${total} ${unit}. ${missing === 1 ? 'Falta 1' : `Faltam ${missing}`}.`
}
