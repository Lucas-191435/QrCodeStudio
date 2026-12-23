/** Texto numa linha só e sem espaços nas pontas. Um campo de uma linha pode receber quebras do histórico salvo. */
export function toSingleLine(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').trim()
}
