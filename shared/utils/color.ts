import type { HexColor } from '../types/qr'

/**
 * Abaixo deste contraste entre a Cor do QR e a Cor de fundo, alguns leitores podem não
 * reconhecer o QR Code. É um aviso, não um erro: a Geração continua permitida.
 */
export const LOW_CONTRAST_RATIO = 3

function relativeLuminance(color: HexColor): number {
  const channels = [1, 3, 5].map(start => Number.parseInt(color.slice(start, start + 2), 16) / 255)
  const [r, g, b] = channels.map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contraste WCAG 2.1 entre duas cores `#rrggbb`, de 1 (iguais) a 21 (preto e branco). */
export function contrastRatio(a: HexColor, b: HexColor): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}
