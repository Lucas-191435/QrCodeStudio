import { describe, expect, test } from 'bun:test'
import { contrastRatio, LOW_CONTRAST_RATIO } from '../../shared/utils/color'
import { isQrError } from '../../shared/utils/qr-error'

describe('contrastRatio', () => {
  test('preto e branco dão 21:1, cores iguais dão 1:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5)
    expect(contrastRatio('#fa4616', '#fa4616')).toBeCloseTo(1, 5)
  })

  test('bate com os valores da identidade visual', () => {
    expect(contrastRatio('#ffffff', '#fa4616')).toBeCloseTo(3.53, 2)
    expect(contrastRatio('#ffffff', '#d4380b')).toBeCloseTo(4.81, 2)
    expect(contrastRatio('#ffffff', '#012d3d')).toBeCloseTo(14.54, 2)
  })

  test('cinza-claro sobre branco fica abaixo do limite de aviso; preto sobre off-white, acima', () => {
    expect(contrastRatio('#cccccc', '#ffffff')).toBeLessThan(LOW_CONTRAST_RATIO)
    expect(contrastRatio('#000000', '#f3f1ec')).toBeGreaterThan(LOW_CONTRAST_RATIO)
  })
})

describe('isQrError', () => {
  test('aceita só objetos com código conhecido e mensagem', () => {
    expect(isQrError({ code: 'timeout', message: 'x' })).toBe(true)
    expect(isQrError({ code: 'invalid-config', message: 'x', field: 'size' })).toBe(true)
    for (const value of [null, undefined, 'erro', {}, { code: 'outro', message: 'x' }, { code: 'network' }]) {
      expect(isQrError(value)).toBe(false)
    }
  })
})
