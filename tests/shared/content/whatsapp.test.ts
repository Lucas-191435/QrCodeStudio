import { describe, expect, test } from 'bun:test'
import type { Content } from '../../../shared/types/content'
import { buildContent, readContent, summarizeContent, summaryText } from '../../../shared/utils/content'

const build = (phone: string, message = '') => buildContent('whatsapp', { phone, message })
const phoneErrorOf = (phone: string) => {
  const result = build(phone)
  return result.ok ? null : result.errors.phone
}

describe('número', () => {
  test.each([
    ['(61) 91234-5678', '5561912345678'],
    ['(61) 3234-5678', '556132345678'],
    ['(55) 99123-4567', '5555991234567'],
    ['+5561912345678', '5561912345678'],
    ['+12025550100', '12025550100']
  ])('%s vai com o código do país e só dígitos', (phone, digits) => {
    expect(build(phone)).toEqual({ ok: true, data: `https://wa.me/${digits}` })
  })

  test.each([
    ['', 'Preencha o número do WhatsApp.'],
    ['  ', 'Preencha o número do WhatsApp.'],
    ['(20) 91234-5678', 'O DDD 20 não existe.'],
    ['(61) 81234-5678', 'O celular começa com 9 depois do DDD.'],
    ['(61) 9123', 'Digite o telefone completo, com DDD.'],
    ['+123', 'Digite o número com o código do país, por exemplo +1 202 555 0100.']
  ])('recusa "%s"', (phone, message) => {
    expect(phoneErrorOf(phone)).toBe(message)
  })
})

describe('mensagem', () => {
  const messageOf = (message: string) => {
    const result = build('(61) 91234-5678', message)
    if (!result.ok) throw new Error('inválido')
    return new URL(result.data).searchParams.get('text')
  }

  test('é codificada, com acentos, emoji, quebra de linha e símbolos de URL', () => {
    expect(build('(61) 91234-5678', 'Olá & até'))
      .toEqual({ ok: true, data: 'https://wa.me/5561912345678?text=Ol%C3%A1%20%26%20at%C3%A9' })
    const message = 'Olá! 😀\n1 + 1 = 2? 100% #já & fim'
    expect(messageOf(message)).toBe(message)
  })

  test('só espaços conta como vazia', () => {
    expect(messageOf(' \n ')).toBeNull()
  })

  test('um emoji cortado ao meio não lança erro', () => {
    expect(messageOf('oi \uD83D')).toBe('oi \uFFFD')
  })
})

describe('histórico e Resumo', () => {
  const content: Content = { type: 'whatsapp', fields: { phone: '(61) 91234-5678', message: ' Olá ' } }

  test('os campos voltam como foram digitados', () => {
    expect(readContent(JSON.parse(JSON.stringify(content)), 'https://wa.me/5561912345678?text=Ol%C3%A1')).toEqual(content)
  })

  test('campo com o tipo errado vira Texto', () => {
    const data = 'https://wa.me/5561912345678'
    expect(readContent({ type: 'whatsapp', fields: { phone: '(61) 91234-5678' } }, data))
      .toEqual({ type: 'text', fields: { text: data } })
  })

  test('mostra o número, sem a mensagem', () => {
    expect(summarizeContent(content)).toEqual({ type: 'whatsapp', label: 'WhatsApp', text: '(61) 91234-5678' })
    expect(summaryText(content)).toBe('WhatsApp: (61) 91234-5678')
  })
})
