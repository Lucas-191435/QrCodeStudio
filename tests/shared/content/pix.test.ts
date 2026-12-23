import { describe, expect, test } from 'bun:test'
import type { PixFields, PixKeyType } from '../../../shared/types/content'
import { buildContent, readContent, summarizeContent, summaryText } from '../../../shared/utils/content'
import { crc16 } from '../../../shared/utils/content/br-code'
import { isValidCnpj, isValidCpf } from '../../../shared/utils/content/documents'
import { parseAmount, pixDescriptionMax } from '../../../shared/utils/content/pix'
import { checkPixKey } from '../../../shared/utils/content/pix-key'

const RANDOM_KEY = '123e4567-e12b-12d1-a456-426655440000'
const fields = (overrides: Partial<PixFields> = {}): PixFields => ({
  keyType: 'random',
  key: RANDOM_KEY,
  name: 'Fulano de Tal',
  city: 'BRASILIA',
  amount: '',
  txid: '',
  description: '',
  ...overrides
})
const pix = (overrides: Partial<PixFields> = {}) => buildContent('pix', fields(overrides))
const errorsOf = (overrides: Partial<PixFields>) => {
  const result = pix(overrides)
  return result.ok ? {} : result.errors
}

describe('BR Code', () => {
  test('CRC16: o valor de verificação do algoritmo', () => {
    expect(crc16('123456789')).toBe('29B1')
  })

  test('o exemplo do manual do Banco Central sai idêntico', () => {
    expect(pix()).toEqual({
      ok: true,
      data: '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D'
    })
  })

  test('com todos os campos: tira acentos e normaliza a chave e o valor', () => {
    expect(pix({
      keyType: 'phone',
      key: '(61) 91234-5678',
      name: 'João da Silva',
      city: 'São Paulo',
      amount: '1.234,50',
      txid: 'PEDIDO123',
      description: 'Café e pão'
    })).toEqual({
      ok: true,
      data: '00020126500014br.gov.bcb.pix0114+55619123456780210Cafe e pao52040000530398654071234.505802BR5913Joao da Silva6009Sao Paulo62130509PEDIDO12363042877'
    })
  })
})

describe('chaves', () => {
  test.each([
    ['cpf', '123.456.789-09', '12345678909'],
    ['cnpj', '12.ABC.345/01DE-35', '12ABC34501DE35'],
    ['cnpj', '00.038.166/0001-05', '00038166000105'],
    ['phone', '(61) 91234-5678', '+5561912345678'],
    ['email', 'Fulano@Example.com', 'fulano@example.com'],
    ['random', RANDOM_KEY.toUpperCase(), RANDOM_KEY]
  ] as [PixKeyType, string, string][])('%s %s vai normalizada', (keyType, key, normalized) => {
    const result = pix({ keyType, key })
    expect(result.ok && result.data).toContain(`01${normalized.length}${normalized}`)
  })

  test.each([
    ['cpf', '', 'Preencha a chave Pix.'],
    ['cpf', '123.4', 'O CPF tem 11 números. Faltam 7.'],
    ['cpf', '123.456.789-00', 'Este CPF não é válido. Confira os números.'],
    ['cpf', '111.111.111-11', 'Este CPF não é válido. Confira os números.'],
    ['cnpj', '12.ABC.345/01DE-3', 'O CNPJ tem 14 caracteres. Falta 1.'],
    ['cnpj', '12.ABC.345/01DE-36', 'Este CNPJ não é válido. Confira os caracteres.'],
    ['cnpj', '00.000.000/0000-00', 'Este CNPJ não é válido. Confira os caracteres.'],
    ['phone', '(20) 91234-5678', 'O DDD 20 não existe.'],
    ['phone', '(61) 31234-5678', 'O celular começa com 9 depois do DDD.'],
    ['phone', '(61) 91234-567', 'O celular com DDD tem 11 números. Falta 1.'],
    ['phone', '619123456789', 'O celular com DDD tem 11 números.'],
    ['email', 'nome@exemplo', 'Digite um e-mail válido, por exemplo nome@exemplo.com.br.'],
    ['email', 'a..b@c.com', 'Digite um e-mail válido, por exemplo nome@exemplo.com.br.'],
    ['email', `${'a'.repeat(72)}@b.com`, 'O e-mail pode ter até 77 caracteres.'],
    ['random', '123e4567', 'A chave aleatória tem 32 caracteres. Faltam 24.'],
    ['random', RANDOM_KEY.replace('-', ''), 'Esta chave aleatória não é válida. Confira os caracteres.']
  ] as [PixKeyType, string, string][])('%s %p: %s', (keyType, key, message) => {
    expect(errorsOf({ keyType, key })).toEqual({ key: message })
  })

  test('e-mail de 77 caracteres passa', () => {
    expect(errorsOf({ keyType: 'email', key: `${'a'.repeat(71)}@b.com` })).toEqual({})
  })

  test('complete avisa quando entrou o último caractere, menos no e-mail', () => {
    expect(checkPixKey('cpf', '123.456.789-0').complete).toBe(false)
    expect(checkPixKey('cpf', '123.456.789-00').complete).toBe(true)
    expect(checkPixKey('phone', '(61) 91234-5678')).toEqual({ error: null, complete: true })
    expect(checkPixKey('email', 'a@b.com')).toEqual({ error: null, complete: false })
  })

  test('documentos: letra nas duas últimas posições não vale', () => {
    expect(isValidCnpj('12ABC34501DE3A')).toBe(false)
    expect(isValidCnpj('12abc34501de35')).toBe(false)
    expect(isValidCpf('1234567890')).toBe(false)
  })
})

describe('nome, cidade, valor, identificador e descrição', () => {
  test('obrigatórios', () => {
    expect(errorsOf({ name: ' ', city: '' })).toEqual({
      name: 'Preencha o nome de quem recebe.',
      city: 'Preencha a cidade.'
    })
  })

  test('limites, contados sem os acentos', () => {
    expect(errorsOf({ name: 'ã'.repeat(25), city: 'é'.repeat(15) })).toEqual({})
    expect(errorsOf({ name: 'a'.repeat(26) }).name).toStartWith('Use até 25 caracteres.')
    expect(errorsOf({ city: 'a'.repeat(16) }).city).toStartWith('Use até 15 caracteres.')
  })

  test('emoji e outros símbolos são recusados', () => {
    const message = 'Use só letras, números e pontuação simples.'
    expect(errorsOf({ name: 'Ana 😀', city: 'Natal 😀', description: '😀' }))
      .toEqual({ name: message, city: message, description: message })
  })

  test.each([
    ['10', '10.00'], ['10,5', '10.50'], ['10.50', '10.50'], ['1.234,56', '1234.56'], ['1.234', '1234.00'],
    ['1.234.567,89', '1234567.89'], ['0,01', '0.01'], ['007', '7.00'], ['9999999999,99', '9999999999.99']
  ])('valor %p vira %p', (text, amount) => {
    expect(parseAmount(text)).toBe(amount)
  })

  test.each(['0', '0,00', '-1', '1,234', '10,555', '1.23.4', ',50', '10,', 'abc', '99999999999'])('valor %p é recusado', (amount) => {
    expect(errorsOf({ amount })).toEqual({ amount: 'Digite um valor válido, por exemplo 10,50.' })
  })

  test('identificador', () => {
    expect(errorsOf({ txid: 'a'.repeat(25) })).toEqual({})
    for (const txid of ['a b', 'pedido-1', 'a'.repeat(26)]) {
      expect(errorsOf({ txid })).toEqual({ txid: 'Use só letras e números, sem espaços, até 25.' })
    }
  })

  test('o limite da descrição depende da chave', () => {
    expect(pixDescriptionMax({ keyType: 'cpf', key: '123.456.789-09' })).toBe(62)
    expect(pixDescriptionMax({ keyType: 'random', key: RANDOM_KEY })).toBe(37)
    expect(pixDescriptionMax({ keyType: 'email', key: `${'a'.repeat(71)}@b.com` })).toBe(0)
    expect(errorsOf({ description: 'a'.repeat(37) })).toEqual({})
    expect(errorsOf({ description: 'a'.repeat(38) }))
      .toEqual({ description: 'Com esta chave, a descrição pode ter até 37 caracteres.' })
  })
})

describe('histórico e Resumo', () => {
  const content = { type: 'pix' as const, fields: fields({ name: ' João ', amount: '1.234,5', description: 'Café' }) }

  test('os campos voltam como foram digitados', () => {
    const built = buildContent('pix', content.fields)
    expect(readContent(JSON.parse(JSON.stringify(content)), built.ok ? built.data : '')).toEqual(content)
  })

  test('tipo de chave desconhecido vira Texto', () => {
    expect(readContent({ type: 'pix', fields: { ...content.fields, keyType: 'evp' } }, 'x').type).toBe('text')
  })

  test('mostra nome e valor, sem a chave', () => {
    expect(summaryText(content)).toBe('Pix: João · R$ 1.234,50')
    expect(summaryText({ type: 'pix', fields: fields() })).toBe('Pix: Fulano de Tal')
    expect(JSON.stringify(summarizeContent(content))).not.toContain(RANDOM_KEY)
  })
})
