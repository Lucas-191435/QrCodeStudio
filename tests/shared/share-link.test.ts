import { describe, expect, test } from 'bun:test'
import type { QrConfig } from '../../shared/types/qr'
import { buildContent } from '../../shared/utils/content'
import {
  buildShareLink,
  isSensitiveContent,
  parseShareHash,
  SHARE_LINK_MAX_LENGTH,
  shareBlock,
  visibleText
} from '../../shared/utils/share-link'

const ORIGIN = 'http://localhost:3000'

const config = (data: string, change: Partial<QrConfig> = {}): QrConfig =>
  ({ data, size: 500, color: '#012d3d', bgColor: '#ffffff', format: 'svg', ...change })

const hashOf = (value: QrConfig) => new URL(buildShareLink(value, ORIGIN)).hash
/** Fragmento da versão 1 com qualquer texto dentro, como num link montado à mão. */
const handmade = (text: string | Uint8Array) => `#1.${Buffer.from(text).toString('base64url')}`

/** O texto que um tipo monta, pelas regras de verdade dele. */
function built(result: ReturnType<typeof buildContent>): string {
  if (!result.ok) throw new Error(`campos inválidos: ${JSON.stringify(result.errors)}`)
  return result.data
}

const CODES = {
  wifi: built(buildContent('wifi', { ssid: 'Café', security: 'WPA', password: 'segredo123', hidden: false })),
  openWifi: built(buildContent('wifi', { ssid: 'Café', security: 'nopass', password: '', hidden: true })),
  contact: built(buildContent('contact', {
    firstName: 'João', lastName: '', phone: '(61) 91234-5678', email: '', company: '', jobTitle: '', website: ''
  })),
  pix: built(buildContent('pix', {
    keyType: 'random', key: '123e4567-e12b-12d1-a456-426655440000', name: 'Fulano', city: 'BRASILIA', amount: '', txid: '', description: ''
  }))
}

describe('ida e volta', () => {
  test.each([
    'https://supranet.com.br/?a=1&b=2#topo',
    '100% + ação = "ok" <script>alert(1)</script>',
    '  espaços nas pontas  ',
    'linha 1\nlinha 2\r\nlinha 3',
    '😀 👨‍👩‍👧 \\n'
  ])('%j volta igual nos três formatos', (data) => {
    for (const format of ['png', 'jpeg', 'svg'] as const) {
      const original = config(data, { format })
      expect(parseShareHash(hashOf(original))).toEqual({ ok: true, config: original })
    }
  })

  test('o link só tem, depois do #, caracteres que o roteador não altera', () => {
    expect(buildShareLink(config('a&b#c%d+😀'), ORIGIN)).toMatch(/^http:\/\/localhost:3000\/qr#1\.[\w-]+$/)
  })

  test('leva só a Configuração', () => {
    const extra = { ...config('oi'), id: 'segredo' }
    expect(buildShareLink(extra, ORIGIN)).toBe(buildShareLink(config('oi'), ORIGIN))
  })
})

// Links já enviados não podem parar de abrir. Se este teste falhar, conserte o leitor, não o link.
test('links da versão 1 escritos por extenso continuam abrindo', () => {
  expect(parseShareHash('#1.eyJkYXRhIjoiaHR0cHM6Ly9zdXByYW5ldC5jb20uYnIiLCJzaXplIjo1MDAsImNvbG9yIjoiIzAxMmQzZCIsImJnQ29sb3IiOiIjZmZmZmZmIiwiZm9ybWF0Ijoic3ZnIn0'))
    .toEqual({ ok: true, config: config('https://supranet.com.br') })
  expect(parseShareHash('#1.eyJkYXRhIjoiT2zDoSAmIPCfmIAiLCJzaXplIjoxNTAsImNvbG9yIjoiIzAwMDAwMCIsImJnQ29sb3IiOiIjZjNmMWVjIiwiZm9ybWF0IjoicG5nIn0'))
    .toEqual({ ok: true, config: { data: 'Olá & 😀', size: 150, color: '#000000', bgColor: '#f3f1ec', format: 'png' } })
})

describe('links que não abrem', () => {
  test.each(['', '#'])('%j não tem dados', (hash) => {
    expect(parseShareHash(hash)).toEqual({ ok: false, reason: 'missing' })
  })

  test('outra versão', () => {
    expect(parseShareHash(hashOf(config('oi')).replace('#1.', '#2.'))).toEqual({ ok: false, reason: 'version' })
  })

  test.each([
    ['sem versão', '#abc'],
    ['versão sem dados', '#1.'],
    ['fora do base64url', '#1.a+b/c='],
    ['base64 quebrado', '#1.abcde'],
    ['UTF-8 inválido', handmade(new Uint8Array([0x22, 0xFF, 0x22]))],
    ['JSON quebrado', handmade('{"data":')],
    ['null', handmade('null')],
    ['lista', handmade('[]')],
    ['campo faltando', handmade(JSON.stringify({ ...config('oi'), format: undefined }))],
    ['conteúdo que não é texto', handmade(JSON.stringify({ ...config('oi'), data: 123 }))],
    ['tamanho inválido', handmade(JSON.stringify(config('oi', { size: 5000 })))],
    ['cor inválida', handmade(JSON.stringify(config('oi', { color: '#azul' })))],
    ['cores iguais', handmade(JSON.stringify(config('oi', { bgColor: '#012d3d' })))],
    ['meio emoji', handmade(JSON.stringify(config('oi \uD83D')))]
  ])('%s é inválido', (_name, hash) => {
    expect(parseShareHash(hash)).toEqual({ ok: false, reason: 'invalid' })
  })

  test('cortado em qualquer ponto, nunca abre outra Configuração', () => {
    const hash = hashOf(config('https://supranet.com.br/contato'))
    for (let length = 0; length < hash.length; length++) expect(parseShareHash(hash.slice(0, length)).ok).toBe(false)
  })

  test('campo desconhecido é ignorado', () => {
    expect(parseShareHash(handmade(JSON.stringify({ ...config('oi'), novo: true })))).toEqual({ ok: true, config: config('oi') })
  })

  test('código sensível montado à mão é recusado', () => {
    for (const code of Object.values(CODES)) {
      expect(parseShareHash(handmade(JSON.stringify(config(code))))).toEqual({ ok: false, reason: 'sensitive' })
    }
  })
})

describe('isSensitiveContent', () => {
  test('reconhece o que Wi-Fi, Contato e Pix montam, também com espaços antes e em minúsculas', () => {
    for (const code of Object.values(CODES)) {
      expect(isSensitiveContent(code)).toBe(true)
      expect(isSensitiveContent(`\n  ${code.toLowerCase()}`)).toBe(true)
    }
  })

  test.each(['MECARD:N:João;;', 'otpauth://totp/app?secret=ABC', 'Wifi: senha123'])('bloqueia %j', (data) => {
    expect(isSensitiveContent(data)).toBe(true)
  })

  test.each([
    'Senha do WIFI: no balcão',
    '000201',
    'https://supranet.com.br',
    built(buildContent('whatsapp', { phone: '(61) 91234-5678', message: 'Olá' })),
    built(buildContent('app-store', { url: 'https://play.google.com/store/apps/details?id=com.exemplo.app' }))
  ])('não bloqueia %j', (data) => {
    expect(isSensitiveContent(data)).toBe(false)
  })
})

describe('shareBlock', () => {
  test('libera o comum e explica o bloqueio do sensível', () => {
    expect(shareBlock(config('https://supranet.com.br'), ORIGIN)).toBeNull()
    expect(shareBlock(config(CODES.pix), ORIGIN)).toContain('baixe a imagem')
  })

  test('o limite vale para o link inteiro, com o endereço da app', () => {
    const value = config('a'.repeat(1000))
    const rest = buildShareLink(value, '').length
    const origin = (length: number) => 'https://'.padEnd(length, 'a')
    expect(buildShareLink(value, origin(SHARE_LINK_MAX_LENGTH - rest))).toHaveLength(SHARE_LINK_MAX_LENGTH)
    expect(shareBlock(value, origin(SHARE_LINK_MAX_LENGTH - rest))).toBeNull()
    expect(shareBlock(value, origin(SHARE_LINK_MAX_LENGTH - rest + 1))).toContain('longo demais')
  })
})

describe('visibleText', () => {
  test('marca o que é invisível ou inverte o texto', () => {
    expect(visibleText('https://exemplo.com/\u202Emoc.ocnab')).toBe('https://exemplo.com/\uFFFDmoc.ocnab')
    expect(visibleText('a\u200Bb\u0000c\u2066d\uFEFFe\u007F')).toBe('a\uFFFDb\uFFFDc\uFFFDd\uFFFDe\uFFFD')
  })

  test('mantém acentos, emojis compostos, tabulação e quebras de linha', () => {
    expect(visibleText('ação 👨‍👩‍👧\tfim\nlinha\r\noutra')).toBe('ação 👨‍👩‍👧\tfim\nlinha\noutra')
  })
})
