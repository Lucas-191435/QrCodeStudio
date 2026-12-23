import { describe, expect, test } from 'bun:test'
import type { QrConfigInput } from '../../shared/types/qr'
import {
  DEFAULT_QR_CONFIG,
  normalizeHexColor,
  QR_DATA_MAX_BYTES,
  toInvalidConfigError,
  utf8ByteLength,
  validateQrConfig
} from '../../shared/utils/qr-options'

const valid: QrConfigInput = { ...DEFAULT_QR_CONFIG, data: 'https://example.com' }

describe('normalizeHexColor', () => {
  test('aceita com e sem #, em qualquer caixa', () => {
    expect(normalizeHexColor('#FF0000')).toBe('#ff0000')
    expect(normalizeHexColor('ff0000')).toBe('#ff0000')
    expect(normalizeHexColor(' #00Aa11 ')).toBe('#00aa11')
  })

  test('rejeita o que não é #rrggbb', () => {
    for (const value of ['#fff', 'GG0000', '#ff00001', '255-0-0', '', 123, null, undefined]) {
      expect(normalizeHexColor(value)).toBeNull()
    }
  })
})

describe('validateQrConfig', () => {
  test('aceita uma Configuração válida e normaliza as cores', () => {
    const result = validateQrConfig({ ...valid, color: 'FF0000', bgColor: '#FFFFFF' })
    expect(result).toEqual({
      ok: true,
      config: { data: 'https://example.com', size: 300, color: '#ff0000', bgColor: '#ffffff', format: 'png' }
    })
  })

  test('aceita o Tamanho como string, como vem da query do proxy', () => {
    const result = validateQrConfig({ ...valid, size: '500' })
    expect(result.ok && result.config.size).toBe(500)
  })

  test('aceita os limites de Tamanho', () => {
    expect(validateQrConfig({ ...valid, size: 10 }).ok).toBe(true)
    expect(validateQrConfig({ ...valid, size: 1000 }).ok).toBe(true)
  })

  test('rejeita Tamanho fora do limite, fracionário ou não numérico', () => {
    for (const size of [9, 1001, 0, -300, 300.5, '', 'abc', '300px', null, ['300', '500']]) {
      const result = validateQrConfig({ ...valid, size })
      expect(result.ok).toBe(false)
      expect(!result.ok && result.errors.size).toContain('entre 10 e 1000')
    }
  })

  test('rejeita Conteúdo vazio ou só com espaços', () => {
    for (const data of ['', '   ', undefined, 42]) {
      const result = validateQrConfig({ ...valid, data })
      expect(!result.ok && result.errors.data).toBe('Digite um texto ou URL para gerar o QR Code.')
    }
  })

  test('aceita Conteúdo no limite de bytes e rejeita acima dele', () => {
    expect(validateQrConfig({ ...valid, data: 'a'.repeat(QR_DATA_MAX_BYTES) }).ok).toBe(true)
    const result = validateQrConfig({ ...valid, data: 'a'.repeat(QR_DATA_MAX_BYTES + 1) })
    expect(!result.ok && result.errors.data).toContain('longo demais')
  })

  test('conta bytes UTF-8: acentos e emojis ocupam mais de 1', () => {
    // 1450 "ç" = 2900 bytes (no limite); 1451 passa do limite.
    expect(validateQrConfig({ ...valid, data: 'ç'.repeat(1450) }).ok).toBe(true)
    expect(validateQrConfig({ ...valid, data: 'ç'.repeat(1451) }).ok).toBe(false)
    // 900 emojis = 3600 bytes: a API devolveria a imagem de erro.
    expect(validateQrConfig({ ...valid, data: '😀'.repeat(900) }).ok).toBe(false)
  })

  test('utf8ByteLength', () => {
    expect(utf8ByteLength('abc')).toBe(3)
    expect(utf8ByteLength('ç')).toBe(2)
    expect(utf8ByteLength('😀')).toBe(4)
  })

  test('preserva o Conteúdo como foi digitado, sem trim', () => {
    const result = validateQrConfig({ ...valid, data: '  olá  ' })
    expect(result.ok && result.config.data).toBe('  olá  ')
  })

  test('rejeita cores inválidas, com erro no campo certo', () => {
    const result = validateQrConfig({ ...valid, color: 'red', bgColor: '#12' })
    expect(result.ok).toBe(false)
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['bgColor', 'color'])
  })

  test('rejeita Cor do QR igual à Cor de fundo, mesmo com caixa diferente', () => {
    const result = validateQrConfig({ ...valid, color: '#ABCDEF', bgColor: 'abcdef' })
    expect(!result.ok && result.errors.bgColor).toBe('A cor do QR e a cor de fundo precisam ser diferentes.')
  })

  test('rejeita Formato fora da lista', () => {
    for (const format of ['gif', 'eps', 'PNG', 'jpg', '', undefined]) {
      const result = validateQrConfig({ ...valid, format })
      expect(!result.ok && result.errors.format).toBeTruthy()
    }
  })

  test('devolve todos os erros de uma vez', () => {
    const result = validateQrConfig({})
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['bgColor', 'color', 'data', 'format', 'size'])
  })
})

describe('toInvalidConfigError', () => {
  test('usa o primeiro campo com erro', () => {
    expect(toInvalidConfigError({ size: 'Tamanho inválido.', format: 'Formato inválido.' })).toEqual({
      code: 'invalid-config',
      message: 'Tamanho inválido.',
      field: 'size'
    })
  })

  test('tem mensagem padrão sem campos', () => {
    expect(toInvalidConfigError({})).toEqual({
      code: 'invalid-config',
      message: 'A configuração do QR Code é inválida.'
    })
  })
})
