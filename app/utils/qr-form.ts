import type { Content, ContentFieldsMap, ContentType, FieldErrors, PixKeyType } from '../../shared/types/content'
import type { HistoryItem } from '../../shared/types/history'
import type { HexColor, QrConfig, QrFieldErrors, QrFormat } from '../../shared/types/qr'
import { buildContent, CONTENT_CODECS } from '../../shared/utils/content'
import { DEFAULT_QR_CONFIG, utf8ByteLength, validateQrConfig } from '../../shared/utils/qr-options'

/**
 * Estado editável do formulário. O Conteúdo fica em campos, por tipo, e o Tamanho em texto,
 * porque o campo livre pode estar vazio ou incompleto enquanto o usuário digita.
 */
export interface QrFormState {
  contentType: ContentType
  /** Os campos de todos os tipos, para a troca de tipo não perder o que foi digitado. */
  contents: ContentFieldsMap
  /** O que foi digitado em cada tipo de chave Pix. A chave em uso fica em `contents.pix.key`. */
  pixKeys: Record<PixKeyType, string>
  size: string
  color: HexColor
  bgColor: HexColor
  format: QrFormat
}

function emptyContents(): ContentFieldsMap {
  return {
    'text': CONTENT_CODECS.text.empty(),
    'url': CONTENT_CODECS.url.empty(),
    'wifi': CONTENT_CODECS.wifi.empty(),
    'contact': CONTENT_CODECS.contact.empty(),
    'whatsapp': CONTENT_CODECS.whatsapp.empty(),
    'pix': CONTENT_CODECS.pix.empty(),
    'app-store': CONTENT_CODECS['app-store'].empty()
  }
}

function emptyPixKeys(): Record<PixKeyType, string> {
  return { cpf: '', cnpj: '', phone: '', email: '', random: '' }
}

/** O formulário vazio, com a Configuração padrão. */
export function emptyQrFormState(): QrFormState {
  const { size, color, bgColor, format } = DEFAULT_QR_CONFIG
  return {
    contentType: 'text',
    contents: emptyContents(),
    pixKeys: emptyPixKeys(),
    size: String(size),
    color,
    bgColor,
    format
  }
}

/**
 * Abre um item no formulário. Os campos dos outros tipos continuam como estavam em `previous`.
 * Os campos são copiados: digitar no formulário não pode mudar o item do histórico.
 */
export function toQrFormState(
  { config, content }: Pick<HistoryItem, 'config' | 'content'>,
  previous: QrFormState = emptyQrFormState()
): QrFormState {
  return {
    contentType: content.type,
    contents: { ...previous.contents, [content.type]: { ...content.fields } },
    // As chaves digitadas antes são de outro Pix, não do que está abrindo.
    pixKeys: content.type === 'pix' ? emptyPixKeys() : previous.pixKeys,
    size: String(config.size),
    color: config.color,
    bgColor: config.bgColor,
    format: config.format
  }
}

/** Os erros de cada tipo, para o componente do tipo receber só os dele. */
export type ContentErrors = { [T in ContentType]?: FieldErrors<ContentFieldsMap[T]> }

export type QrFormValidation =
  | { ok: true, config: QrConfig, content: Content }
  | {
    ok: false
    /** `data` só aparece quando o texto montado passa do limite; campo inválido fica em `contentErrors`. */
    errors: QrFieldErrors
    contentErrors: ContentErrors
  }

/** Monta o Conteúdo e valida o formulário inteiro. Devolve todos os erros de uma vez, um por campo. */
export function validateQrForm({ contentType, contents, ...options }: QrFormState): QrFormValidation {
  const built = buildContent(contentType, contents[contentType])
  // Com o Conteúdo inválido, um texto qualquer no lugar dele deixa validar os outros campos.
  const validation = validateQrConfig({ ...options, data: built.ok ? built.data : '-' })

  if (!built.ok) {
    return { ok: false, errors: validation.ok ? {} : validation.errors, contentErrors: { [contentType]: built.errors } }
  }
  if (!validation.ok) return { ok: false, errors: validation.errors, contentErrors: {} }
  return {
    ok: true,
    config: validation.config,
    // O TypeScript perde a ligação entre o tipo e os campos numa união; aqui os dois vêm do mesmo tipo.
    content: { type: contentType, fields: { ...contents[contentType] } } as Content
  }
}

/**
 * Antes do primeiro "Gerar": só os erros dos campos de que a pessoa já saiu e que não estão vazios.
 * Campo obrigatório vazio só acusa no "Gerar".
 */
export function visitedContentErrors(
  { contentType, contents }: Pick<QrFormState, 'contentType' | 'contents'>,
  errors: ContentErrors,
  visited: ReadonlySet<string>
): ContentErrors {
  const values: Record<string, unknown> = { ...contents[contentType] }
  const shown = Object.entries(errors[contentType] ?? {})
    .filter(([field]) => visited.has(field) && values[field] !== '')
  return { [contentType]: Object.fromEntries(shown) }
}

/** Bytes do texto montado, ou 0 se os campos ainda não montam nada. */
export function contentBytes({ contentType, contents }: Pick<QrFormState, 'contentType' | 'contents'>): number {
  const built = buildContent(contentType, contents[contentType])
  return built.ok ? utf8ByteLength(built.data) : 0
}

export const SIZE_PRESETS = [150, 300, 500, 1000] as const

export interface ColorPreset {
  value: HexColor
  label: string
}

/** Cores do QR: escuras, para leitura; incluem o azul-petróleo e o laranja de texto da identidade. */
export const QR_COLOR_PRESETS: readonly ColorPreset[] = [
  { value: '#000000', label: 'Preto' },
  { value: '#012d3d', label: 'Azul-petróleo' },
  { value: '#c9340a', label: 'Laranja' },
  { value: '#1b7a3c', label: 'Verde' }
]

export const BG_COLOR_PRESETS: readonly ColorPreset[] = [
  { value: '#ffffff', label: 'Branco' },
  { value: '#f3f1ec', label: 'Off-white' },
  { value: '#ffede5', label: 'Pêssego' },
  { value: '#e7f0fa', label: 'Azul-claro' }
]

export const FORMAT_OPTIONS: readonly { value: QrFormat, label: string, hint: string }[] = [
  { value: 'png', label: 'PNG', hint: 'imagem' },
  { value: 'jpeg', label: 'JPEG', hint: 'foto' },
  { value: 'svg', label: 'SVG', hint: 'vetor' }
]
