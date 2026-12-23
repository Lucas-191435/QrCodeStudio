import type { ContentCodec, TextFields } from '../../types/content'
import { toRecord } from './record'

/** Texto livre: vai para o QR Code exatamente como foi digitado, com espaços nas pontas e quebras de linha. */
export const textCodec: ContentCodec<TextFields> = {
  label: 'Texto',
  empty: () => ({ text: '' }),
  build({ text }) {
    if (text.trim() === '') return { ok: false, errors: { text: 'Digite um texto para gerar o QR Code.' } }
    return { ok: true, data: text }
  },
  read(value) {
    const text = toRecord(value)?.text
    return typeof text === 'string' ? { text } : null
  },
  summarize: ({ text }) => text
}
