import { describe, expect, test } from 'bun:test'
import { qrFileName } from '../../app/utils/qr-file'

describe('qrFileName', () => {
  test('usa o Conteúdo sem protocolo, acentos nem símbolos', () => {
    expect(qrFileName({ data: 'https://supranet.com.br/', format: 'png' })).toBe('qr-supranet-com-br.png')
    expect(qrFileName({ data: 'Cardápio do Café!', format: 'svg' })).toBe('qr-cardapio-do-cafe.svg')
  })

  test('JPEG sai com extensão .jpg', () => {
    expect(qrFileName({ data: 'foto', format: 'jpeg' })).toBe('qr-foto.jpg')
  })

  test('corta em 40 caracteres sem terminar em hífen', () => {
    const name = qrFileName({ data: `${'a'.repeat(39)} b c d`, format: 'png' })
    expect(name).toBe(`qr-${'a'.repeat(39)}.png`)
  })

  test('Conteúdo sem letras nem números vira qr-code', () => {
    expect(qrFileName({ data: '😀 !!!', format: 'png' })).toBe('qr-code.png')
  })
})
