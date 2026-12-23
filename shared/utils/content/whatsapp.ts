import type { ContentCodec, WhatsAppFields } from '../../types/content'
import { onlyDigits } from './masks'
import { normalizePhone, phoneError } from './phone'
import { toRecord } from './record'
import { toSingleLine } from './single-line'

/**
 * Conversa no WhatsApp, pelo link oficial: https://wa.me/<número>?text=<mensagem>. O número vai com o
 * código do país e só com dígitos. Aceita fixo, porque o WhatsApp Business também funciona nele.
 */
export const whatsappCodec: ContentCodec<WhatsAppFields> = {
  label: 'WhatsApp',
  empty: () => ({ phone: '', message: '' }),
  build(fields) {
    const phone = toSingleLine(fields.phone)
    const error = phone ? phoneError(phone) : 'Preencha o número do WhatsApp.'
    if (error) return { ok: false, errors: { phone: error } }

    // toWellFormed: um emoji cortado ao meio faria o encodeURIComponent lançar erro.
    const message = encodeURIComponent(fields.message.trim().toWellFormed())
    const link = `https://wa.me/${onlyDigits(normalizePhone(phone))}`
    return { ok: true, data: message ? `${link}?text=${message}` : link }
  },
  read(value) {
    const { phone, message } = toRecord(value) ?? {}
    return typeof phone === 'string' && typeof message === 'string' ? { phone, message } : null
  },
  summarize: ({ phone }) => toSingleLine(phone)
}
