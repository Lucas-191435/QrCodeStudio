import { rateLimitedError } from '../../shared/utils/qr-error'
import { toInvalidConfigError, validateQrConfig } from '../../shared/utils/qr-options'
import { fetchQrImage, GoQrError } from '../utils/goqr'

/**
 * GET /api/qr?data=â€¦&size=â€¦&color=â€¦&bgColor=â€¦&format=â€¦
 * Valida a ConfiguraÃ§Ã£o, busca a imagem no goQR.me e a devolve com o tipo original.
 * Em erro responde JSON com `data: QrError` (400 ConfiguraÃ§Ã£o invÃ¡lida, 429 limite de requisiÃ§Ãµes,
 * 502 serviÃ§o, 504 timeout).
 */
export default defineEventHandler(async (event) => {
  // Antes de validar: requisiÃ§Ãµes invÃ¡lidas tambÃ©m contam, e nÃ£o chamam o goQR.
  const limit = checkQrRateLimit(event)
  if (limit && !limit.allowed) {
    setResponseHeaders(event, { 'retry-after': limit.retryAfterSeconds, 'cache-control': 'no-store' })
    throw createError({
      statusCode: 429,
      statusMessage: 'Too Many Requests',
      data: rateLimitedError(limit.retryAfterSeconds)
    })
  }

  const validation = validateQrConfig(getQuery(event))
  if (!validation.ok) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid QR config',
      data: toInvalidConfigError(validation.errors)
    })
  }

  const { goqrBaseUrl } = useRuntimeConfig(event)

  try {
    const image = await fetchQrImage(validation.config, { baseUrl: goqrBaseUrl })
    setResponseHeaders(event, {
      'content-type': image.contentType,
      // A mesma ConfiguraÃ§Ã£o gera sempre a mesma imagem.
      'cache-control': 'public, max-age=604800, immutable',
      'x-content-type-options': 'nosniff',
      // O SVG Ã© servido da nossa origem: sem scripts nem recursos externos se for aberto direto.
      'content-security-policy': 'default-src \'none\'; style-src \'unsafe-inline\''
    })
    return image.body
  }
  catch (error) {
    if (error instanceof GoQrError) {
      throw createError({ statusCode: error.statusCode, statusMessage: error.qrError.code, data: error.qrError })
    }
    throw error
  }
})
