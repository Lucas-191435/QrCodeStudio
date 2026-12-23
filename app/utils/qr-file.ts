import type { QrConfig, QrFormat } from '../../shared/types/qr'

const EXTENSIONS: Record<QrFormat, string> = { png: 'png', jpeg: 'jpg', svg: 'svg' }

/** Parte legível do nome do arquivo, tirada do Conteúdo: sem acentos, protocolo nem símbolos. */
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

/** Nome do arquivo baixado, ex.: `qr-supranet-com-br.png`. */
export function qrFileName(config: Pick<QrConfig, 'data' | 'format'>): string {
  const slug = slugify(config.data)
  return `${slug ? `qr-${slug}` : 'qr-code'}.${EXTENSIONS[config.format]}`
}
