/**
 * Dígito verificador por módulo 11, com pesos de 2 a `maxWeight` da direita para a esquerda.
 * Cada caractere vale o código ASCII menos 48: um número vale ele mesmo, e "A" vale 17. É a regra do
 * CNPJ alfanumérico, emitido desde julho de 2026, e dá o mesmo resultado nos só com números.
 */
function checkDigit(text: string, maxWeight: number): string {
  let sum = 0
  let weight = 2
  for (let i = text.length - 1; i >= 0; i--) {
    sum += (text.charCodeAt(i) - 48) * weight
    weight = weight === maxWeight ? 2 : weight + 1
  }
  const rest = sum % 11
  return rest < 2 ? '0' : String(11 - rest)
}

function hasValidCheckDigits(document: string, maxWeight: number): boolean {
  // 111.111.111-11 e parecidos passam no cálculo, mas não existem.
  if (/^(.)\1+$/.test(document)) return false
  const base = document.slice(0, -2)
  const first = checkDigit(base, maxWeight)
  return document.endsWith(first + checkDigit(base + first, maxWeight))
}

/** CPF só com os 11 números, sem pontuação. */
export function isValidCpf(cpf: string): boolean {
  return /^\d{11}$/.test(cpf) && hasValidCheckDigits(cpf, 11)
}

/** CNPJ sem pontuação: 12 letras maiúsculas ou números, e 2 números. */
export function isValidCnpj(cnpj: string): boolean {
  return /^[A-Z\d]{12}\d{2}$/.test(cnpj) && hasValidCheckDigits(cnpj, 9)
}
