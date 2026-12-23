import type { Content } from '../../shared/types/content'
import type { QrFormat } from '../../shared/types/qr'
import { summaryText } from '../../shared/utils/content'

const EXTENSIONS: Record<QrFormat, string> = { png: 'png', jpeg: 'jpg', svg: 'svg' }

/** Parte legível do nome do arquivo, tirada do Resumo: sem acentos, protocolo nem símbolos. */
function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '')
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '')
}

/** Nome do arquivo baixado, ex.: `qr-supranet-com-br.png`. Sai do Resumo, então nunca leva a senha do Wi-Fi. */
export function qrFileName(content: Content, format: QrFormat): string {
  const slug = slugify(summaryText(content))
  return `${slug ? `qr-${slug}` : 'qr-code'}.${EXTENSIONS[format]}`
}
