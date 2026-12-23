import type { HexColor, QrConfig, QrFormat } from '../../shared/types/qr'
import { DEFAULT_QR_CONFIG } from '../../shared/utils/qr-options'

/**
 * Estado editável do formulário. Igual à Configuração, mas com o Tamanho em texto,
 * porque o campo livre pode estar vazio ou incompleto enquanto o usuário digita.
 */
export interface QrFormState {
  data: string
  size: string
  color: HexColor
  bgColor: HexColor
  format: QrFormat
}

export function toQrFormState(config: Readonly<QrConfig> = DEFAULT_QR_CONFIG): QrFormState {
  return { ...config, size: String(config.size) }
}

export const SIZE_PRESETS = [150, 300, 500, 1000] as const

export interface ColorPreset {
  value: HexColor
  label: string
}

/** Cores do QR: escuras, para leitura; incluem o azul-petróleo e o laranja de texto da identidade. */
export const QR_COLOR_PRESETS: readonly ColorPreset[] = [
  { value: '#000000', label: 'Preto' },
  { value: '#012d3d', label: 'Azul-petróleo' },
  { value: '#c9340a', label: 'Laranja' },
  { value: '#1b7a3c', label: 'Verde' }
]

export const BG_COLOR_PRESETS: readonly ColorPreset[] = [
  { value: '#ffffff', label: 'Branco' },
  { value: '#f3f1ec', label: 'Off-white' },
  { value: '#ffede5', label: 'Pêssego' },
  { value: '#e7f0fa', label: 'Azul-claro' }
]

export const FORMAT_OPTIONS: readonly { value: QrFormat, label: string, hint: string }[] = [
  { value: 'png', label: 'PNG', hint: 'imagem' },
  { value: 'jpeg', label: 'JPEG', hint: 'foto' },
  { value: 'svg', label: 'SVG', hint: 'vetor' }
]
