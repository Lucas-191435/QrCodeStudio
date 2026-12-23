import type {
  Content,
  ContentCodec,
  ContentFieldsMap,
  ContentResult,
  ContentSummary,
  ContentType
} from '../../types/content'
import { appStoreCodec } from './app-store'
import { contactCodec } from './contact'
import { pixCodec } from './pix'
import { toRecord } from './record'
import { textCodec } from './text'
import { urlCodec } from './url'
import { whatsappCodec } from './whatsapp'
import { wifiCodec } from './wifi'

/** As regras de cada Tipo de conteúdo. Tipo novo entra aqui e em `ContentFieldsMap`. */
export const CONTENT_CODECS: { [T in ContentType]: ContentCodec<ContentFieldsMap[T]> } = {
  'text': textCodec,
  'url': urlCodec,
  'wifi': wifiCodec,
  'contact': contactCodec,
  'whatsapp': whatsappCodec,
  'pix': pixCodec,
  'app-store': appStoreCodec
}

function isContentType(value: unknown): value is ContentType {
  return typeof value === 'string' && Object.hasOwn(CONTENT_CODECS, value)
}

/** Valida os campos e monta o Conteúdo. É genérica para o TypeScript ligar o tipo aos campos dele. */
export function buildContent<T extends ContentType>(
  type: T,
  fields: ContentFieldsMap[T]
): ContentResult<ContentFieldsMap[T]> {
  return CONTENT_CODECS[type].build(fields)
}

/** Os campos salvos, se tiverem o formato certo e montarem exatamente `data`; senão, null. */
function readFields<T extends ContentType>(type: T, value: unknown, data: string): ContentFieldsMap[T] | null {
  const fields = CONTENT_CODECS[type].read(value)
  if (!fields) return null
  const result = buildContent(type, fields)
  return result.ok && result.data === data ? fields : null
}

/**
 * Lê o tipo e os campos salvos com um item, sem nunca lançar erro. O que falta, está estragado
 * ou não monta o mesmo `data` vira Texto com o `data` inteiro: o QR Code do item não muda.
 */
export function readContent(value: unknown, data: string): Content {
  const { type, fields: saved } = toRecord(value) ?? {}
  if (isContentType(type)) {
    const fields = readFields(type, saved, data)
    // O TypeScript perde a ligação entre o tipo e os campos numa união; o `readFields` a garante.
    if (fields) return { type, fields } as Content
  }
  return { type: 'text', fields: { text: data } }
}

function summarizeFields<T extends ContentType>(type: T, fields: ContentFieldsMap[T]): string {
  return CONTENT_CODECS[type].summarize(fields)
}

export function summarizeContent({ type, fields }: Content): ContentSummary {
  return { type, label: CONTENT_CODECS[type].label, text: summarizeFields(type, fields) }
}

const SELF_EXPLANATORY: ReadonlySet<ContentType> = new Set(['text', 'url', 'app-store'])

/** O Resumo numa linha: "Wi-Fi: Café da Praça". Em Texto, URL e Loja de apps, só o texto, que já se explica. */
export function summaryText(content: Content): string {
  const { type, label, text } = summarizeContent(content)
  return SELF_EXPLANATORY.has(type) ? text : `${label}: ${text}`
}
