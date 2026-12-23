import type { H3Event } from 'h3'
import { createRateLimiter, type RateLimiter, type TakeResult } from './rate-limit'

interface RateLimitConfig {
  enabled: boolean
  capacity: number
  refillPerMinute: number
  trustProxy: boolean
}

/** Um limitador por processo, recriado só se a configuração mudar. */
let current: { signature: string, limiter: RateLimiter } | null = null

function limiterFor(config: RateLimitConfig): RateLimiter {
  const signature = `${config.capacity}/${config.refillPerMinute}`
  if (current?.signature !== signature) {
    current = { signature, limiter: createRateLimiter({ capacity: config.capacity, refillPerMinute: config.refillPerMinute }) }
  }
  return current.limiter
}

/**
 * Consulta o limite do /api/qr para o cliente da requisição. null quando o limite está desligado.
 * O cliente é o IP do socket; o X-Forwarded-For só vale com `trustProxy`, porque sem um proxy
 * reverso confiável qualquer um forja esse cabeçalho. Sem IP, todos dividem a chave "unknown".
 */
export function checkQrRateLimit(event: H3Event): TakeResult | null {
  const { rateLimit } = useRuntimeConfig(event) as unknown as { rateLimit: RateLimitConfig }
  if (!rateLimit.enabled) return null
  const ip = getRequestIP(event, { xForwardedFor: rateLimit.trustProxy }) ?? 'unknown'
  return limiterFor(rateLimit).take(ip)
}
