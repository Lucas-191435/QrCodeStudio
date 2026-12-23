import { describe, expect, test } from 'bun:test'
import type { QrPreferences } from '../../shared/types/preferences'
import {
  ORIGINAL_PREFERENCES,
  parseStoredPreferences,
  samePreferences,
  serializePreferences,
  validatePreferences
} from '../../shared/utils/preferences'
import { DEFAULT_QR_CONFIG } from '../../shared/utils/qr-options'

const blue: QrPreferences = { size: 500, color: '#012d3d', bgColor: '#ffffff', format: 'svg' }

describe('validatePreferences', () => {
  test('não depende do Conteúdo e normaliza os campos', () => {
    expect(validatePreferences({ size: '0500', color: '#012D3D', bgColor: 'ffffff', format: 'svg' })).toEqual(blue)
    expect(validatePreferences({ ...blue, data: '' })).toEqual(blue)
  })

  test('nunca devolve o Conteúdo', () => {
    expect(validatePreferences({ ...blue, data: 'segredo' })).toEqual(blue)
  })

  test.each([
    ['tamanho vazio', { size: '' }],
    ['tamanho fora do limite', { size: 1001 }],
    ['cor inválida', { color: 'azul' }],
    ['cores iguais', { bgColor: '#012d3d' }],
    ['formato desconhecido', { format: 'gif' }]
  ])('%s é inválido', (_name, change) => {
    expect(validatePreferences({ ...blue, ...change })).toBeNull()
  })
})

test('o Padrão original é o DEFAULT_QR_CONFIG sem o Conteúdo', () => {
  const { data: _data, ...appearance } = DEFAULT_QR_CONFIG
  expect(ORIGINAL_PREFERENCES).toEqual(appearance)
})

test('samePreferences compara os quatro campos', () => {
  expect(samePreferences(blue, { ...blue })).toBe(true)
  const changes: Partial<QrPreferences>[] = [{ size: 300 }, { color: '#000000' }, { bgColor: '#f3f1ec' }, { format: 'png' }]
  for (const change of changes) expect(samePreferences(blue, { ...blue, ...change })).toBe(false)
})

describe('formato salvo', () => {
  test('gravar e ler devolve o mesmo', () => {
    expect(parseStoredPreferences(serializePreferences(blue))).toEqual(blue)
  })

  test('uma Configuração inteira não leva o Conteúdo para o texto gravado', () => {
    const config = { ...blue, data: 'WIFI:T:WPA;S:casa;P:segredo;;' }
    expect(serializePreferences(config)).not.toContain('segredo')
  })

  test.each([
    ['nada salvo', null],
    ['JSON quebrado', '{quebrado'],
    ['null', 'null'],
    ['lista', '[]'],
    ['outra versão', JSON.stringify({ version: 2, preferences: blue })],
    ['sem preferências', JSON.stringify({ version: 1 })],
    ['campo faltando', JSON.stringify({ version: 1, preferences: { ...blue, format: undefined } })],
    ['campo inválido', JSON.stringify({ version: 1, preferences: { ...blue, size: 5 } })]
  ])('%s vira null', (_name, raw) => {
    expect(parseStoredPreferences(raw)).toBeNull()
  })
})
