import { HISTORY_LIMIT } from '../../shared/utils/history'

/** O valor do atributo `data-tour` dos elementos que cada passo aponta. */
export type TourTarget = 'content-type' | 'appearance' | 'generate' | 'highlight' | 'history'

export interface TourStep {
  target: TourTarget
  title: string
  text: string
}

/** Os textos valem em qualquer estado da tela: citam botões que podem ainda não ter aparecido, sem apontar para eles. */
export const TOUR_STEPS: readonly TourStep[] = [
  {
    target: 'content-type',
    title: 'Escolha o tipo de conteúdo',
    text: 'Texto, URL, Wi-Fi, Contato, WhatsApp, Pix ou Loja de apps. Os campos logo abaixo mudam conforme o tipo.'
  },
  {
    target: 'appearance',
    title: 'Ajuste o visual',
    text: 'Defina o tamanho, as cores e o formato. Ao criar um QR Code, "Usar como padrão" faz o formulário abrir sempre com estes valores.'
  },
  {
    target: 'generate',
    title: 'Gere e depois salve',
    text: '"Gerar QR Code" mostra o resultado, mas não o guarda. Depois de gerar, aparece também o botão "Salvar no histórico".'
  },
  {
    target: 'highlight',
    title: 'Veja, baixe e compartilhe',
    text: 'O QR Code gerado aparece no Destaque, com os botões para baixar a imagem e compartilhar por link. Wi-Fi, Contato e Pix só podem ser baixados.'
  },
  {
    target: 'history',
    title: 'Volte aos QR Codes salvos',
    text: `Os últimos ${HISTORY_LIMIT} que você salvar ficam neste navegador. Clique em um para reabrir, ou use os botões dele para editar e excluir.`
  }
]

/** Em pixels, a partir do canto da janela. Um DOMRect serve. */
export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

export interface Size {
  width: number
  height: number
}

/** Folga entre o alvo e o anel em volta dele. */
const RING_PADDING = 8
/** Distância entre o anel e o balão. */
const BALLOON_GAP = 14
/** Distância mínima entre o balão e a borda da tela. */
const SCREEN_EDGE = 12
/** Onde o anel para no topo: o cabeçalho fixo (64 px) e uma folga. O Destaque, fixo na rolagem, para no mesmo ponto. */
const TOP_LIMIT = 72

/** A área que cobre todos os elementos do passo, com a folga do anel, ou null se não há nenhum. */
export function targetArea(boxes: readonly Box[]): Box | null {
  if (!boxes.length) return null
  return {
    left: Math.min(...boxes.map(box => box.left)) - RING_PADDING,
    top: Math.min(...boxes.map(box => box.top)) - RING_PADDING,
    right: Math.max(...boxes.map(box => box.right)) + RING_PADDING,
    bottom: Math.max(...boxes.map(box => box.bottom)) + RING_PADDING
  }
}

/** Quanto rolar para o alvo ficar logo abaixo do cabeçalho. 0 se ele, com o balão embaixo, já cabe na tela. */
export function scrollDelta(area: Box, balloon: Size, viewport: Size): number {
  const fits = area.top >= TOP_LIMIT && area.bottom + BALLOON_GAP + balloon.height + SCREEN_EDGE <= viewport.height
  return fits ? 0 : area.top - TOP_LIMIT
}

/** Onde pôr o balão: à direita do alvo, à esquerda, abaixo, acima ou, se não couber, no rodapé da tela. */
export function placeBalloon(area: Box, balloon: Size, viewport: Size): { left: number, top: number } {
  const maxLeft = viewport.width - balloon.width - SCREEN_EDGE
  const maxTop = viewport.height - balloon.height - SCREEN_EDGE
  // Alinhado ao começo do alvo, sem sair da tela.
  const left = clamp(area.left, maxLeft)
  const top = clamp(area.top, maxTop)

  const onRight = area.right + BALLOON_GAP
  if (onRight <= maxLeft) return { left: onRight, top }
  const onLeft = area.left - BALLOON_GAP - balloon.width
  if (onLeft >= SCREEN_EDGE) return { left: onLeft, top }
  const below = area.bottom + BALLOON_GAP
  if (below <= maxTop) return { left, top: clamp(below, maxTop) }
  const above = area.top - BALLOON_GAP - balloon.height
  if (above >= SCREEN_EDGE) return { left, top: clamp(above, maxTop) }
  return { left, top: Math.max(SCREEN_EDGE, maxTop) }
}

function clamp(value: number, max: number): number {
  return Math.max(SCREEN_EDGE, Math.min(value, max))
}
