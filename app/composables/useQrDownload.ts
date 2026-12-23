import type { GeneratedQr } from './useQrGenerator'

/**
 * Baixa o QR Code em Destaque. A imagem já está no navegador (object URL do proxy),
 * então o download não faz outra requisição nem depende de CORS do goQR.me.
 */
export function useQrDownload() {
  function download(qr: GeneratedQr): string {
    const fileName = qrFileName(qr.content, qr.config.format)
    const link = document.createElement('a')
    link.href = qr.url
    link.download = fileName
    document.body.append(link)
    link.click()
    link.remove()
    return fileName
  }

  return { download }
}
