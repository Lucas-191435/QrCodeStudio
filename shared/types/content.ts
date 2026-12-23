/** Tipo de conteúdo: como o Conteúdo é preenchido e montado. Não confundir com o Formato da imagem. */
export type ContentType = 'text' | 'url' | 'wifi' | 'contact' | 'whatsapp' | 'pix' | 'app-store'

// Campos do conteúdo: o que a pessoa preenche em cada tipo, guardado como foi digitado.

export interface TextFields {
  text: string
}

export interface UrlFields {
  url: string
}

export type WifiSecurity = 'WPA' | 'WEP' | 'nopass'

export interface WifiFields {
  /** Nome da rede. */
  ssid: string
  security: WifiSecurity
  /** Fica guardada mesmo com a rede aberta, mas só entra no QR Code com WPA ou WEP. */
  password: string
  hidden: boolean
}

export interface ContactFields {
  firstName: string
  lastName: string
  phone: string
  email: string
  company: string
  jobTitle: string
  website: string
}

export interface WhatsAppFields {
  phone: string
  /** Já aparece escrita na conversa. Pode ter várias linhas. */
  message: string
}

export type PixKeyType = 'cpf' | 'cnpj' | 'phone' | 'email' | 'random'

export interface PixFields {
  /** A pessoa escolhe: 11 números podem ser um CPF ou um celular, e errar aqui manda o dinheiro para outra chave. */
  keyType: PixKeyType
  key: string
  name: string
  city: string
  /** Como digitado, ex.: "1.234,50". Vazio: quem paga escolhe. */
  amount: string
  /** Identificador da cobrança. */
  txid: string
  description: string
}

export interface AppStoreFields {
  /** Link do app na App Store ou no Google Play. */
  url: string
}

export interface ContentFieldsMap {
  'text': TextFields
  'url': UrlFields
  'wifi': WifiFields
  'contact': ContactFields
  'whatsapp': WhatsAppFields
  'pix': PixFields
  'app-store': AppStoreFields
}

/** Um tipo e os campos dele, ligados um ao outro. */
export type Content = { [T in ContentType]: { type: T, fields: ContentFieldsMap[T] } }[ContentType]

export type FieldErrors<F> = Partial<Record<keyof F, string>>

/** O texto que vai para o QR Code, ou os erros, um por campo. */
export type ContentResult<F> =
  | { ok: true, data: string }
  | { ok: false, errors: FieldErrors<F> }

/** Versão curta e legível do Conteúdo, sem senha nem chave Pix. */
export interface ContentSummary {
  type: ContentType
  /** Nome do tipo: "Wi-Fi". */
  label: string
  /** O que identifica o Conteúdo: "Café da Praça". */
  text: string
}

/** O que cada Tipo de conteúdo implementa. */
export interface ContentCodec<F> {
  /** Nome do tipo na tela: "Wi-Fi". */
  label: string
  empty(): F
  /** Valida os campos e monta o Conteúdo. */
  build(fields: F): ContentResult<F>
  /** Confere o formato dos campos lidos de fora (localStorage), ou null. Não valida os valores: isso é do `build`. */
  read(value: unknown): F | null
  /** O `text` do Resumo. Nunca inclui senha nem chave Pix. */
  summarize(fields: F): string
}
