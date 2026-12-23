import { beforeEach, describe, expect, test } from 'bun:test'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { usePreferredAppearance } from '../../app/composables/usePreferredAppearance'
import { usePreferencesStore } from '../../app/stores/preferences'
import { emptyQrFormState, type QrFormState } from '../../app/utils/qr-form'
import type { QrPreferences } from '../../shared/types/preferences'

const blue: QrPreferences = { size: 500, color: '#012d3d', bgColor: '#ffffff', format: 'svg' }

const appearanceOf = ({ size, color, bgColor, format }: QrFormState) => ({ size, color, bgColor, format })
const BLUE_FORM = { ...blue, size: '500' }
const ORIGINAL_FORM = appearanceOf(emptyQrFormState())

function setup(stored: QrPreferences | null = blue) {
  usePreferencesStore().connect({ get: async () => stored, save: async () => {}, clear: async () => {} })
  const form = ref(emptyQrFormState())
  return { form, ...usePreferredAppearance(form) }
}

beforeEach(() => setActivePinia(createPinia()))

describe('applySaved', () => {
  test('preenche a Aparência, sem trocar o objeto do formulário', async () => {
    const { form, applySaved } = setup()
    const before = form.value
    await applySaved()
    expect(appearanceOf(form.value)).toEqual(BLUE_FORM)
    expect(form.value).toBe(before)
  })

  test('sem Preferências, não muda nada', async () => {
    const { form, applySaved } = setup(null)
    await applySaved()
    expect(appearanceOf(form.value)).toEqual(ORIGINAL_FORM)
  })

  test('digitar o Conteúdo durante a leitura não impede, e o texto fica', async () => {
    const { form, applySaved } = setup()
    const applying = applySaved()
    form.value.contents.text.text = 'oi'
    await applying
    expect(appearanceOf(form.value)).toEqual(BLUE_FORM)
    expect(form.value.contents.text.text).toBe('oi')
  })

  test('mexer num campo durante a leitura: nenhuma Preferência é aplicada', async () => {
    const { form, applySaved } = setup()
    const applying = applySaved()
    form.value.format = 'jpeg'
    await applying
    expect(appearanceOf(form.value)).toEqual({ ...ORIGINAL_FORM, format: 'jpeg' })
  })

  test('mudar e voltar ao mesmo valor também conta', async () => {
    const { form, applySaved } = setup()
    const applying = applySaved()
    form.value.size = '150'
    form.value.size = '300'
    await applying
    expect(appearanceOf(form.value)).toEqual(ORIGINAL_FORM)
  })

  test('abrir um item (trocar o objeto) também conta', async () => {
    const { form, applySaved } = setup()
    const applying = applySaved()
    form.value = emptyQrFormState()
    await applying
    expect(appearanceOf(form.value)).toEqual(ORIGINAL_FORM)
  })
})

test('restore volta ao Padrão original e mantém o objeto e o Conteúdo', async () => {
  const { form, applySaved, restore } = setup()
  await applySaved()
  form.value.contents.text.text = 'oi'
  const before = form.value
  await restore()
  expect(appearanceOf(form.value)).toEqual(ORIGINAL_FORM)
  expect(form.value).toBe(before)
  expect(form.value.contents.text.text).toBe('oi')
  expect(usePreferencesStore().saved).toBeNull()
})
