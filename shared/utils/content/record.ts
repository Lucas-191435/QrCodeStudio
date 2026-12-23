/** O valor como objeto de chaves desconhecidas, ou null. Para ler dados de fora sem lançar erro. */
export function toRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : null
}
