import { describe, expect, test } from 'bun:test'
import { EDIT_CONFLICT_MESSAGE, editSaveBlock, hasUnsavedPreview } from '../../app/utils/edit'
import type { HistoryItem } from '../../shared/types/history'
import type { QrConfig } from '../../shared/types/qr'

const config = (data: string, overrides: Partial<QrConfig> = {}): QrConfig =>
  ({ data, size: 300, color: '#000000', bgColor: '#ffffff', format: 'png', ...overrides })
const item = (id: string, data: string): HistoryItem => ({ id, config: config(data), createdAt: '2026-12-23T10:00:00.000Z' })

const editing = item('a', 'alfa')
const items = [editing, item('b', 'beta')]

describe('editSaveBlock', () => {
  test('pode salvar quando o Destaque mostra exatamente o formulário', () => {
    expect(editSaveBlock({ editing, form: config('alfa 2'), shown: config('alfa 2'), items })).toBeNull()
  })

  test('salvar sem mudar nada vale (o item só sobe)', () => {
    expect(editSaveBlock({ editing, form: config('alfa'), shown: config('alfa'), items })).toBeNull()
  })

  test('formulário inválido bloqueia', () => {
    expect(editSaveBlock({ editing, form: null, shown: config('alfa'), items })).toContain('Corrija os campos')
  })

  test('sem prévia, ou prévia diferente do formulário, bloqueia', () => {
    expect(editSaveBlock({ editing, form: config('alfa 2'), shown: null, items })).toContain('Gere o QR Code')
    expect(editSaveBlock({ editing, form: config('alfa 2'), shown: config('alfa'), items })).toContain('Gere o QR Code')
    expect(editSaveBlock({ editing, form: config('alfa', { size: 500 }), shown: config('alfa'), items })).toContain('Gere o QR Code')
  })

  test('igual a outro item bloqueia', () => {
    expect(editSaveBlock({ editing, form: config('beta'), shown: config('beta'), items })).toBe(EDIT_CONFLICT_MESSAGE)
  })
})

describe('hasUnsavedPreview', () => {
  test('só quando o Destaque mostra algo diferente do item em Edição', () => {
    expect(hasUnsavedPreview(editing, config('alfa 2'))).toBe(true)
    expect(hasUnsavedPreview(editing, config('alfa'))).toBe(false)
    expect(hasUnsavedPreview(editing, null)).toBe(false)
    expect(hasUnsavedPreview(null, config('x'))).toBe(false)
  })
})
