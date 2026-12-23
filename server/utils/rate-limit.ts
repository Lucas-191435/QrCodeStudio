/**
 * Limite de requisições por cliente (token bucket), sem dependência do Nitro: testável com
 * um relógio injetado. O bucket começa cheio (`capacity` fichas); cada requisição gasta uma,
 * e as fichas voltam aos poucos (`refillPerMinute`). Admite rajadas curtas e limita o uso contínuo.
 */

export interface Bucket {
  tokens: number
  /** Instante (ms) da última atualização das fichas. */
  updatedAt: number
}

export interface RateLimitOptions {
  /** Máximo de fichas: o tamanho da rajada permitida. */
  capacity: number
  /** Fichas devolvidas por minuto: o ritmo contínuo permitido. */
  refillPerMinute: number
}

export interface TakeResult {
  allowed: boolean
  bucket: Bucket
  /** Segundos até haver uma ficha de novo (0 quando a requisição passou). */
  retryAfterSeconds: number
}

/** Fichas disponíveis em `now`, contando o que voltou desde a última atualização. */
export function tokensAt(bucket: Bucket | undefined, now: number, { capacity, refillPerMinute }: RateLimitOptions): number {
  if (!bucket) return capacity
  const elapsed = Math.max(0, now - bucket.updatedAt)
  return Math.min(capacity, bucket.tokens + elapsed * (refillPerMinute / 60_000))
}

/** Tenta gastar uma ficha. Devolve o bucket atualizado, que o chamador guarda. */
export function take(bucket: Bucket | undefined, now: number, options: RateLimitOptions): TakeResult {
  const tokens = tokensAt(bucket, now, options)
  if (tokens >= 1) return { allowed: true, bucket: { tokens: tokens - 1, updatedAt: now }, retryAfterSeconds: 0 }
  const missingMs = options.refillPerMinute > 0 ? (1 - tokens) / (options.refillPerMinute / 60_000) : Infinity
  const retryAfterSeconds = Number.isFinite(missingMs) ? Math.max(1, Math.ceil(missingMs / 1000)) : 60
  return { allowed: false, bucket: { tokens, updatedAt: now }, retryAfterSeconds }
}

/** Onde os buckets ficam. A versão em memória serve a uma instância; outra pode usar Redis. */
export interface RateLimitStore {
  get(key: string): Bucket | undefined
  set(key: string, bucket: Bucket): void
  /** Tira os buckets inativos e, se ainda passar do teto, os usados há mais tempo. */
  sweep(isIdle: (bucket: Bucket) => boolean): void
  readonly size: number
}

export function createMemoryStore({ maxEntries }: { maxEntries: number }): RateLimitStore {
  // O Map mantém a ordem de inserção; regravar uma chave a move para o fim (usada por último).
  const buckets = new Map<string, Bucket>()
  return {
    get: key => buckets.get(key),
    set(key, bucket) {
      buckets.delete(key)
      buckets.set(key, bucket)
    },
    sweep(isIdle) {
      for (const [key, bucket] of buckets) if (isIdle(bucket)) buckets.delete(key)
      for (const key of buckets.keys()) {
        if (buckets.size <= maxEntries) break
        buckets.delete(key)
      }
    },
    get size() {
      return buckets.size
    }
  }
}

export interface RateLimiterOptions extends RateLimitOptions {
  store?: RateLimitStore
  /** Teto de clientes guardados. */
  maxEntries?: number
  /** A limpeza roda a cada N chamadas (sem timer, para não segurar o processo). */
  sweepEvery?: number
  now?: () => number
}

export interface RateLimiter {
  take(key: string): TakeResult
}

/** Limitador com armazenamento e limpeza. A limpeza roda dentro do `take`: sem setInterval. */
export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const { maxEntries = 10_000, sweepEvery = 500, now = Date.now } = options
  const store = options.store ?? createMemoryStore({ maxEntries })
  let calls = 0

  return {
    take(key) {
      const at = now()
      if (++calls % sweepEvery === 0 || store.size > maxEntries) {
        // Cheio de novo = cliente inativo: esquecê-lo dá no mesmo que guardar um bucket cheio.
        store.sweep(bucket => tokensAt(bucket, at, options) >= options.capacity)
      }
      const result = take(store.get(key), at, options)
      store.set(key, result.bucket)
      return result
    }
  }
}
