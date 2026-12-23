import type { ContactFields, ContentCodec, FieldErrors } from '../../types/content'
import { isEmail } from './email'
import { normalizePhone, phoneError } from './phone'
import { toRecord } from './record'
import { toSingleLine } from './single-line'
import { normalizeUrl, URL_ERROR } from './url'

/** Só nos campos de texto. O `:` não entra: os leitores não desfazem `\:`, e a barra apareceria no contato. */
function escapeVCard(text: string): string {
  return text.replace(/[\\;,]/g, '\\$&')
}

/** Os campos sem espaços nas pontas. */
function clean(fields: ContactFields): ContactFields {
  return {
    firstName: toSingleLine(fields.firstName),
    lastName: toSingleLine(fields.lastName),
    phone: toSingleLine(fields.phone),
    email: toSingleLine(fields.email),
    company: toSingleLine(fields.company),
    jobTitle: toSingleLine(fields.jobTitle),
    website: toSingleLine(fields.website)
  }
}

function fullName({ firstName, lastName }: ContactFields): string {
  return [firstName, lastName].filter(Boolean).join(' ')
}

function validate({ firstName, phone, email, website }: ContactFields): FieldErrors<ContactFields> {
  const errors: FieldErrors<ContactFields> = {}
  if (!firstName) errors.firstName = 'Preencha o nome.'

  const phoneMessage = phone ? phoneError(phone) : null
  if (phoneMessage) errors.phone = phoneMessage
  else if (!phone && !email && !website) errors.phone = 'Preencha o telefone, o e-mail ou o site.'

  if (email && !isEmail(email)) errors.email = 'Digite um e-mail válido, por exemplo nome@exemplo.com.'
  if (website && normalizeUrl(website) === null) errors.website = URL_ERROR
  return errors
}

/**
 * Cartão de visita em vCard 3.0 (RFC 2426), a versão com menos relatos de problema nas câmeras.
 * Linhas separadas por CRLF e sem a dobra em 75 caracteres, que a RFC só recomenda: ela pode partir
 * um acento ao meio e é mais um ponto de falha nos leitores.
 */
export const contactCodec: ContentCodec<ContactFields> = {
  label: 'Contato',
  empty: () => ({ firstName: '', lastName: '', phone: '', email: '', company: '', jobTitle: '', website: '' }),
  build(fields) {
    const contact = clean(fields)
    const errors = validate(contact)
    if (Object.keys(errors).length > 0) return { ok: false, errors }

    const phone = contact.phone && normalizePhone(contact.phone)
    // Só um celular do Brasil é certamente um celular; os outros vão sem o tipo.
    const phoneType = /^\+55\d{2}9\d{8}$/.test(phone) ? ';TYPE=CELL' : ''
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${escapeVCard(contact.lastName)};${escapeVCard(contact.firstName)};;;`,
      `FN:${escapeVCard(fullName(contact))}`,
      contact.company && `ORG:${escapeVCard(contact.company)}`,
      contact.jobTitle && `TITLE:${escapeVCard(contact.jobTitle)}`,
      phone && `TEL${phoneType}:${phone}`,
      contact.email && `EMAIL:${contact.email}`,
      contact.website && `URL:${normalizeUrl(contact.website)}`,
      'END:VCARD'
    ]
    return { ok: true, data: lines.filter(Boolean).join('\r\n') }
  },
  read(value) {
    const { firstName, lastName, phone, email, company, jobTitle, website } = toRecord(value) ?? {}
    if (typeof firstName !== 'string' || typeof lastName !== 'string' || typeof phone !== 'string') return null
    if (typeof email !== 'string' || typeof website !== 'string') return null
    if (typeof company !== 'string' || typeof jobTitle !== 'string') return null
    return { firstName, lastName, phone, email, company, jobTitle, website }
  },
  summarize: fields => fullName(clean(fields))
}
