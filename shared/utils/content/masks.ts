/** Tira o que o campo não aceita e põe a pontuação. Aplicar de novo não muda o resultado. */
export type Mask = (text: string) => string

export function onlyDigits(text: string): string {
  return text.replace(/\D/g, '')
}

/** Encaixa os caracteres no molde, em que `#` é um caractere. A pontuação só entra se houver algo depois dela. */
function fit(chars: string, mold: string): string {
  let result = ''
  let next = 0
  for (const symbol of mold) {
    if (next >= chars.length) break
    result += symbol === '#' ? chars[next++] : symbol
  }
  return result
}

/**
 * Tira o 55 do Brasil de um celular colado com ele. O 55 também é DDD (Santa Maria, RS): só sai quando
 * sobra número e o que vem depois tem a forma de um celular com DDD.
 */
function withoutCountryCode(digits: string): string {
  return digits.length > 11 && digits.startsWith('55') && digits[4] === '9' ? digits.slice(2) : digits
}

export const maskCpf: Mask = text => fit(onlyDigits(text).slice(0, 11), '###.###.###-##')

/** 12 letras ou números e 2 números. */
export const maskCnpj: Mask = (text) => {
  const chars = text.toUpperCase().replace(/[^A-Z\d]/g, '')
  return fit(chars.slice(0, 12) + onlyDigits(chars.slice(12)).slice(0, 2), '##.###.###/####-##')
}

export const maskMobile: Mask = text => fit(withoutCountryCode(onlyDigits(text)).slice(0, 11), '(##) #####-####')

/** Telefone fixo ou celular do Brasil ou, começando com `+`, o número de qualquer país, sem pontuação. */
export const maskPhone: Mask = (text) => {
  if (text.trimStart().startsWith('+')) return `+${onlyDigits(text).slice(0, 15)}`
  let digits = withoutCountryCode(onlyDigits(text))
  // Fixo colado com o 55. Se depois dele vier um 9, pode ser um celular do DDD 55 com um número a mais.
  if (digits.length === 12 && digits.startsWith('55') && digits[2] !== '9') digits = digits.slice(2)
  return fit(digits.slice(0, 11), digits.length > 10 ? '(##) #####-####' : '(##) ####-####')
}

export const maskEmail: Mask = text => text.replace(/\s/g, '')

export const maskUuid: Mask = text =>
  fit(text.toLowerCase().replace(/[^\da-f]/g, '').slice(0, 32), '########-####-####-####-############')

export const maskAmount: Mask = text => text.replace(/[^\d.,]/g, '')

/** Identificador do Pix: letras e números, até 25. */
export const maskTxid: Mask = text => text.replace(/[^a-z\d]/gi, '').slice(0, 25)

/**
 * Aplica a máscara e diz onde o cursor fica: depois do mesmo caractere. Sem isso, corrigir um número
 * no meio do CPF jogaria o cursor para o fim.
 */
export function applyMask(mask: Mask, text: string, caret: number): { value: string, caret: number } {
  const value = mask(text)
  if (caret >= text.length) return { value, caret: value.length }
  return { value, caret: Math.min(mask(text.slice(0, caret)).length, value.length) }
}
