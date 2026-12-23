import type { ContentCodec, FieldErrors, PixFields } from '../../types/content'
import { brCodeField, sealBrCode } from './br-code'
import { checkPixKey, PIX_KEY_RULES, PIX_KEY_TYPES } from './pix-key'
import { toRecord } from './record'
import { toSingleLine } from './single-line'

export const PIX_NAME_MAX = 25
export const PIX_CITY_MAX = 15
/** Chave e descrição dividem o campo 26, de 99 caracteres. Tirando o que é fixo, sobram 73 para as duas. */
const KEY_AND_DESCRIPTION_MAX = 73
/** O campo 54 tem até 13 caracteres: 9999999999.99. */
const AMOUNT_MAX_LENGTH = 13

const SYMBOLS_ERROR = 'Use só letras, números e pontuação simples.'

/** Como nome, cidade e descrição vão no BR Code: numa linha, sem espaços nas pontas e sem acentos. */
export function toPlainText(text: string): string {
  return toSingleLine(text).normalize('NFD').replace(/[\u0300-\u036F]/g, '')
}

const isAscii = (text: string): boolean => /^[\x20-\x7e]*$/.test(text)

/** Quantos caracteres cabem na descrição com esta chave. */
export function pixDescriptionMax({ keyType, key }: Pick<PixFields, 'keyType' | 'key'>): number {
  return Math.max(0, KEY_AND_DESCRIPTION_MAX - PIX_KEY_RULES[keyType].normalize(key).length)
}

/**
 * "1.234,5" vira "1234.50"; null se não for um valor maior que zero. Aceita vírgula ou ponto nos centavos,
 * e o ponto seguido de três números é de milhar. Não passa por `number`, para não arredondar.
 */
export function parseAmount(text: string): string | null {
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(text) ?? /^(\d+)\.(\d{1,2})$/.exec(text)
  if (!match) return null
  const units = match[1]!.replace(/\./g, '').replace(/^0+(?=\d)/, '')
  const amount = `${units}.${(match[2] ?? '').padEnd(2, '0')}`
  return amount === '0.00' || amount.length > AMOUNT_MAX_LENGTH ? null : amount
}

/** "1234.50" vira "R$ 1.234,50". */
function formatAmount(amount: string): string {
  const [units = '', cents = ''] = amount.split('.')
  return `R$ ${units.replace(/\B(?=(?:\d{3})+$)/g, '.')},${cents}`
}

function validate(fields: PixFields): FieldErrors<PixFields> {
  const errors: FieldErrors<PixFields> = {}
  const { error: keyError } = checkPixKey(fields.keyType, fields.key)
  if (keyError) errors.key = keyError

  const name = toPlainText(fields.name)
  if (name === '') errors.name = 'Preencha o nome de quem recebe.'
  else if (!isAscii(name)) errors.name = SYMBOLS_ERROR
  else if (name.length > PIX_NAME_MAX) {
    errors.name = `Use até ${PIX_NAME_MAX} caracteres. Pode abreviar: o banco mostra o nome cadastrado na chave.`
  }

  const city = toPlainText(fields.city)
  if (city === '') errors.city = 'Preencha a cidade.'
  else if (!isAscii(city)) errors.city = SYMBOLS_ERROR
  else if (city.length > PIX_CITY_MAX) {
    errors.city = `Use até ${PIX_CITY_MAX} caracteres. Pode abreviar, por exemplo S J dos Campos.`
  }

  const amount = fields.amount.trim()
  if (amount !== '' && parseAmount(amount) === null) errors.amount = 'Digite um valor válido, por exemplo 10,50.'

  if (!/^[a-z\d]{0,25}$/i.test(fields.txid.trim())) errors.txid = 'Use só letras e números, sem espaços, até 25.'

  const description = toPlainText(fields.description)
  const descriptionMax = pixDescriptionMax(fields)
  if (!isAscii(description)) errors.description = SYMBOLS_ERROR
  else if (description.length > descriptionMax) {
    errors.description = `Com esta chave, a descrição pode ter até ${descriptionMax} caracteres.`
  }
  return errors
}

/**
 * Pix estático (BR Code, o "Pix Copia e Cola"), conforme o Manual do BR Code e o Manual de Padrões para
 * Iniciação do Pix, do Banco Central. A ordem dos campos faz parte do formato: ela muda o CRC.
 */
export const pixCodec: ContentCodec<PixFields> = {
  label: 'Pix',
  empty: () => ({ keyType: 'cpf', key: '', name: '', city: '', amount: '', txid: '', description: '' }),
  build(fields) {
    const errors = validate(fields)
    if (Object.keys(errors).length > 0) return { ok: false, errors }

    const description = toPlainText(fields.description)
    const amount = parseAmount(fields.amount.trim())
    const account = brCodeField('00', 'br.gov.bcb.pix')
      + brCodeField('01', PIX_KEY_RULES[fields.keyType].normalize(fields.key))
      + (description ? brCodeField('02', description) : '')

    return {
      ok: true,
      data: sealBrCode([
        brCodeField('00', '01'),
        brCodeField('26', account),
        brCodeField('52', '0000'),
        brCodeField('53', '986'),
        amount ? brCodeField('54', amount) : '',
        brCodeField('58', 'BR'),
        brCodeField('59', toPlainText(fields.name)),
        brCodeField('60', toPlainText(fields.city)),
        brCodeField('62', brCodeField('05', fields.txid.trim() || '***'))
      ].join(''))
    }
  },
  read(value) {
    const record = toRecord(value) ?? {}
    const keyType = PIX_KEY_TYPES.find(type => type === record.keyType)
    const { key, name, city, amount, txid, description } = record
    if (!keyType || typeof key !== 'string' || typeof name !== 'string' || typeof city !== 'string') return null
    if (typeof amount !== 'string' || typeof txid !== 'string' || typeof description !== 'string') return null
    return { keyType, key, name, city, amount, txid, description }
  },
  summarize({ name, amount }) {
    const value = parseAmount(amount.trim())
    return value ? `${name.trim()} · ${formatAmount(value)}` : name.trim()
  }
}
