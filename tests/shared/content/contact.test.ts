import { describe, expect, test } from 'bun:test'
import type { ContactFields, Content } from '../../../shared/types/content'
import { buildContent, readContent, summaryText } from '../../../shared/utils/content'
import { URL_ERROR } from '../../../shared/utils/content/url'

const fields = (overrides: Partial<ContactFields> = {}): ContactFields => ({
  firstName: 'João',
  lastName: 'Conceição',
  phone: '(61) 91234-5678',
  email: 'joao@example.com',
  company: 'Ficção, Ltda',
  jobTitle: 'Diretor',
  website: 'example.com',
  ...overrides
})
const contact = (overrides: Partial<ContactFields> = {}) => buildContent('contact', fields(overrides))
const linesOf = (overrides: Partial<ContactFields>): string[] => {
  const result = contact(overrides)
  return result.ok ? result.data.split('\r\n') : []
}
const errorsOf = (overrides: Partial<ContactFields>) => {
  const result = contact(overrides)
  return result.ok ? {} : result.errors
}

describe('montagem do vCard', () => {
  test('todos os campos, com CRLF e nessa ordem', () => {
    expect(contact()).toEqual({
      ok: true,
      data: [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:Conceição;João;;;',
        'FN:João Conceição',
        'ORG:Ficção\\, Ltda',
        'TITLE:Diretor',
        'TEL;TYPE=CELL:+5561912345678',
        'EMAIL:joao@example.com',
        'URL:https://example.com',
        'END:VCARD'
      ].join('\r\n')
    })
  })

  test('campo vazio não gera linha', () => {
    expect(linesOf({ lastName: '', phone: '', company: ' ', jobTitle: '', website: '' }))
      .toEqual(['BEGIN:VCARD', 'VERSION:3.0', 'N:;João;;;', 'FN:João', 'EMAIL:joao@example.com', 'END:VCARD'])
  })

  test('escapa barra, ponto e vírgula e vírgula, mas não dois-pontos', () => {
    const lines = linesOf({ firstName: 'A;B', lastName: 'C\\D', company: 'E: F, G' })
    expect(lines).toContain('N:C\\\\D;A\\;B;;;')
    expect(lines).toContain('FN:A\\;B C\\\\D')
    expect(lines).toContain('ORG:E: F\\, G')
  })

  test('uma quebra de linha num campo não cria outra propriedade', () => {
    expect(linesOf({ company: 'X\r\nTEL:123' })).toContain('ORG:X TEL:123')
  })

  test('só o celular do Brasil leva o tipo CELL', () => {
    expect(linesOf({ phone: '(61) 3234-5678' })).toContain('TEL:+556132345678')
    expect(linesOf({ phone: '+12025550100' })).toContain('TEL:+12025550100')
  })
})

describe('validação do Contato', () => {
  test('nome e pelo menos um meio de contato', () => {
    expect(errorsOf({ firstName: ' ', phone: '', email: '', website: '' })).toEqual({
      firstName: 'Preencha o nome.',
      phone: 'Preencha o telefone, o e-mail ou o site.'
    })
    expect(errorsOf({ phone: '', email: '' })).toEqual({})
  })

  test.each([
    ['(61) 3234-567', 'Digite o telefone completo, com DDD.'],
    ['(6', 'Digite o telefone completo, com DDD.'],
    ['(00) 3234-5678', 'O DDD 00 não existe.'],
    ['(20) 91234-5678', 'O DDD 20 não existe.'],
    ['(61) 81234-5678', 'O celular começa com 9 depois do DDD.'],
    ['619123456789', 'Digite o telefone completo, com DDD.'],
    ['+1202555', 'Digite o número com o código do país, por exemplo +1 202 555 0100.']
  ])('telefone %p: %s', (phone, message) => {
    expect(errorsOf({ phone })).toEqual({ phone: message })
  })

  test('0800 com o código do país passa', () => {
    expect(errorsOf({ phone: '+558001234567' })).toEqual({})
  })

  test('e-mail e site', () => {
    expect(errorsOf({ email: 'joao@', website: 'teste' })).toEqual({
      email: 'Digite um e-mail válido, por exemplo nome@exemplo.com.',
      website: URL_ERROR
    })
  })
})

describe('histórico e Resumo', () => {
  const content: Content = { type: 'contact', fields: fields({ firstName: ' João ' }) }

  test('os campos voltam como foram digitados', () => {
    const built = contact({ firstName: ' João ' })
    expect(readContent(JSON.parse(JSON.stringify(content)), built.ok ? built.data : '')).toEqual(content)
  })

  test('campo faltando vira Texto', () => {
    expect(readContent({ type: 'contact', fields: { firstName: 'João' } }, 'x').type).toBe('text')
  })

  test('mostra o nome completo', () => {
    expect(summaryText(content)).toBe('Contato: João Conceição')
  })
})
