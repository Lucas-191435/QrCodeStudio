import { describe, expect, test } from 'bun:test'
import { ALREADY_SAVED_MESSAGE, currentDraft, EDIT_CONFLICT_MESSAGE, saveBlock, showSave } from '../../app/utils/draft'
import type { HistoryItem } from '../../shared/types/history'
import type { QrConfig } from '../../shared/types/qr'

const config = (data: string, overrides: Partial<QrConfig> = {}): QrConfig =>
  ({ data, size: 300, color: '#000000', bgColor: '#ffffff', format: 'png', ...overrides })
const item = (id: string, data: string): HistoryItem => ({ id, config: config(data), content: { type: 'text', fields: { text: data } }, createdAt: '2026-12-23T10:00:00.000Z' })

const alfa = item('a', 'alfa')
const items = [alfa, item('b', 'beta')]

describe('currentDraft', () => {
  test('criação: o que veio do Gerar e não está no histórico é Rascunho', () => {
    expect(currentDraft({ editing: null, shown: config('novo'), shownKind: 'generate', items })).toEqual(config('novo'))
  })

  test('criação: gerar algo que já está no histórico não é Rascunho', () => {
    expect(currentDraft({ editing: null, shown: config('beta'), shownKind: 'generate', items })).toBeNull()
  })

  test('reexibir um item não é Rascunho', () => {
    expect(currentDraft({ editing: null, shown: config('novo'), shownKind: 'show', items })).toBeNull()
  })

  test('sem nada no Destaque (vazio, carregando ou erro) não há Rascunho', () => {
    expect(currentDraft({ editing: null, shown: null, shownKind: null, items })).toBeNull()
    expect(currentDraft({ editing: alfa, shown: null, shownKind: null, items })).toBeNull()
  })

  test('Edição: só é Rascunho o que difere do item em Edição', () => {
    expect(currentDraft({ editing: alfa, shown: config('alfa 2'), shownKind: 'generate', items })).toEqual(config('alfa 2'))
    expect(currentDraft({ editing: alfa, shown: config('alfa'), shownKind: 'generate', items })).toBeNull()
    expect(currentDraft({ editing: alfa, shown: config('alfa'), shownKind: 'show', items })).toBeNull()
  })

  test('depois de salvar na criação, o Rascunho some (a Configuração está no histórico)', () => {
    const saved = [item('c', 'novo'), ...items]
    expect(currentDraft({ editing: null, shown: config('novo'), shownKind: 'generate', items: saved })).toBeNull()
  })
})

describe('saveBlock', () => {
  test('formulário inválido bloqueia', () => {
    expect(saveBlock({ editing: null, form: null, shown: config('x'), items })).toContain('Corrija os campos')
  })

  test('sem Geração, ou Destaque diferente do formulário, bloqueia', () => {
    expect(saveBlock({ editing: null, form: config('x'), shown: null, items })).toContain('Gere o QR Code')
    expect(saveBlock({ editing: null, form: config('x 2'), shown: config('x'), items })).toContain('Gere o QR Code')
    expect(saveBlock({ editing: alfa, form: config('alfa', { size: 500 }), shown: config('alfa'), items })).toContain('Gere o QR Code')
  })

  test('criação: livre quando o Destaque mostra o formulário e ele não está salvo', () => {
    expect(saveBlock({ editing: null, form: config('novo'), shown: config('novo'), items })).toBeNull()
  })

  test('criação: o que já está no histórico não é salvo de novo', () => {
    expect(saveBlock({ editing: null, form: config('beta'), shown: config('beta'), items })).toBe(ALREADY_SAVED_MESSAGE)
  })

  test('Edição: salvar sem mudar nada vale (o item só sobe)', () => {
    expect(saveBlock({ editing: alfa, form: config('alfa'), shown: config('alfa'), items })).toBeNull()
  })

  test('Edição: livre com mudança gerada', () => {
    expect(saveBlock({ editing: alfa, form: config('alfa 2'), shown: config('alfa 2'), items })).toBeNull()
  })

  test('Edição: igual a outro item bloqueia', () => {
    expect(saveBlock({ editing: alfa, form: config('beta'), shown: config('beta'), items })).toBe(EDIT_CONFLICT_MESSAGE)
  })
})

describe('showSave', () => {
  test('só aparece na Edição ou depois da primeira Geração com sucesso', () => {
    expect(showSave({ editing: null, everGenerated: false })).toBe(false)
    expect(showSave({ editing: null, everGenerated: true })).toBe(true)
    expect(showSave({ editing: alfa, everGenerated: false })).toBe(true)
  })
})
