import { describe, expect, test } from 'bun:test'
import { type Box, placeBalloon, scrollDelta, type Size, targetArea, TOUR_STEPS } from '../../app/utils/tour'
import { HISTORY_LIMIT } from '../../shared/utils/history'

const box = (left: number, top: number, right: number, bottom: number): Box => ({ left, top, right, bottom })
const size = (width: number, height: number): Size => ({ width, height })

const DESKTOP = size(1280, 800)
const PHONE = size(390, 844)
const SMALL_PHONE = size(360, 640)
const SCREENS = [SMALL_PHONE, PHONE, size(768, 1024), DESKTOP, size(1440, 900)]

describe('TOUR_STEPS', () => {
  test('cada passo aponta para um alvo diferente', () => {
    expect(new Set(TOUR_STEPS.map(step => step.target)).size).toBe(TOUR_STEPS.length)
  })

  test('o passo do Histórico diz o limite em vigor', () => {
    expect(TOUR_STEPS.find(step => step.target === 'history')?.text).toContain(`Os últimos ${HISTORY_LIMIT} `)
  })
})

describe('targetArea', () => {
  test('um elemento: a caixa dele com a folga do anel', () => {
    expect(targetArea([box(82, 290, 460, 395)])).toEqual(box(74, 282, 468, 403))
  })

  test('vários elementos, de larguras diferentes: cobre todos', () => {
    expect(targetArea([box(82, 80, 460, 142), box(82, 258, 460, 328), box(68, 338, 474, 372)])).toEqual(box(60, 72, 482, 380))
  })

  test('nenhum elemento: null', () => {
    expect(targetArea([])).toBeNull()
  })
})

describe('scrollDelta', () => {
  const balloon = size(340, 214)

  test('não rola se o alvo e o balão já cabem', () => {
    expect(scrollDelta(box(74, 282, 468, 403), balloon, DESKTOP)).toBe(0)
  })

  test('não rola com o alvo exatamente no limite do topo', () => {
    expect(scrollDelta(box(74, 72, 468, 380), balloon, DESKTOP)).toBe(0)
    // Também quando o alvo é alto demais para caber com o balão.
    expect(scrollDelta(box(74, 72, 468, 900), balloon, DESKTOP)).toBe(0)
  })

  test('desce até o alvo que está mais abaixo', () => {
    expect(scrollDelta(box(74, 700, 468, 760), balloon, DESKTOP)).toBe(628)
  })

  test('só rola quando falta espaço para o balão embaixo do alvo', () => {
    // 214 do balão, 14 de distância e 12 da borda: o alvo pode ir até 560.
    expect(scrollDelta(box(74, 500, 468, 560), balloon, DESKTOP)).toBe(0)
    expect(scrollDelta(box(74, 501, 468, 561), balloon, DESKTOP)).toBe(429)
  })

  test('sobe até o alvo escondido sob o cabeçalho', () => {
    expect(scrollDelta(box(74, 20, 468, 80), balloon, DESKTOP)).toBe(-52)
  })
})

// As medidas vêm da tela de verdade.
describe('placeBalloon', () => {
  test('à direita: Tipo de conteúdo no computador', () => {
    expect(placeBalloon(box(74, 282, 468, 403), size(340, 214), DESKTOP)).toEqual({ left: 482, top: 282 })
  })

  test('à esquerda: Destaque no computador', () => {
    expect(placeBalloon(box(493, 72, 1213, 588), size(340, 236), DESKTOP)).toEqual({ left: 139, top: 72 })
  })

  test('abaixo: Tipo de conteúdo no celular', () => {
    expect(placeBalloon(box(29, 327, 361, 490), size(340, 214), PHONE)).toEqual({ left: 29, top: 504 })
  })

  test('acima: Histórico no computador', () => {
    expect(placeBalloon(box(53, 442, 1213, 698), size(340, 214), DESKTOP)).toEqual({ left: 53, top: 214 })
  })

  test('no rodapé, por cima do alvo: Destaque num celular baixo', () => {
    expect(placeBalloon(box(8, 72, 352, 508), size(340, 237), SMALL_PHONE)).toEqual({ left: 12, top: 391 })
  })

  test('ao lado de um alvo no pé da tela, sobe para caber', () => {
    expect(placeBalloon(box(74, 700, 468, 760), size(340, 214), DESKTOP)).toEqual({ left: 482, top: 574 })
  })

  test.each(SCREENS)('nunca sai da tela em $width × $height', (screen) => {
    const balloon = size(Math.min(340, screen.width - 32), 237)
    for (const width of [300, screen.width - 16]) {
      for (const left of [8, screen.width - width - 8]) {
        for (const height of [60, 400, screen.height * 2]) {
          // De todo acima da tela a todo abaixo dela.
          for (let top = -height - 50; top <= screen.height + 50; top += 25) {
            const place = placeBalloon(box(left, top, left + width, top + height), balloon, screen)
            expect(place.left).toBeGreaterThanOrEqual(12)
            expect(place.top).toBeGreaterThanOrEqual(12)
            expect(place.left + balloon.width).toBeLessThanOrEqual(screen.width - 12)
            expect(place.top + balloon.height).toBeLessThanOrEqual(screen.height - 12)
          }
        }
      }
    }
  })
})
