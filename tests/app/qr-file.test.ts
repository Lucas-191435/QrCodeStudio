import { describe, expect, test } from 'bun:test'
import { qrFileName } from '../../app/utils/qr-file'
import type { Content } from '../../shared/types/content'

const asText = (data: string): Content => ({ type: 'text', fields: { text: data } })

describe('qrFileName', () => {
  test('usa o Conteúdo sem protocolo, acentos nem símbolos', () => {
    expect(qrFileName(asText('https://supranet.com.br/'), 'png')).toBe('qr-supranet-com-br.png')
    expect(qrFileName(asText('Cardápio do Café!'), 'svg')).toBe('qr-cardapio-do-cafe.svg')
  })

  test('Wi-Fi usa o nome da rede, nunca a senha', () => {
    const content: Content = { type: 'wifi', fields: { ssid: 'Café da Praça', security: 'WPA', password: 'segredo123', hidden: false } }
    expect(qrFileName(content, 'png')).toBe('qr-wi-fi-cafe-da-praca.png')
  })

  test('JPEG sai com extensão .jpg', () => {
    expect(qrFileName(asText('foto'), 'jpeg')).toBe('qr-foto.jpg')
  })

  test('corta em 40 caracteres sem terminar em hífen', () => {
    const name = qrFileName(asText(`${'a'.repeat(39)} b c d`), 'png')
    expect(name).toBe(`qr-${'a'.repeat(39)}.png`)
  })

  test('Conteúdo sem letras nem números vira qr-code', () => {
    expect(qrFileName(asText('😀 !!!'), 'png')).toBe('qr-code.png')
  })
})
