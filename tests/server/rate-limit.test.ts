import { describe, expect, test } from 'bun:test'
import { createMemoryStore, createRateLimiter, take, tokensAt } from '../../server/utils/rate-limit'

const options = { capacity: 3, refillPerMinute: 60 } // 1 ficha por segundo

describe('take', () => {
  test('um cliente novo começa com o bucket cheio', () => {
    const result = take(undefined, 0, options)
    expect(result).toEqual({ allowed: true, bucket: { tokens: 2, updatedAt: 0 }, retryAfterSeconds: 0 })
  })

  test('esgota depois da rajada e diz quanto esperar', () => {
    let bucket = take(undefined, 0, options).bucket
    bucket = take(bucket, 0, options).bucket
    bucket = take(bucket, 0, options).bucket
    const blocked = take(bucket, 0, options)
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterSeconds).toBe(1)
  })

  test('as fichas voltam com o tempo, sem passar da capacidade', () => {
    expect(tokensAt({ tokens: 0, updatedAt: 0 }, 1500, options)).toBe(1.5)
    expect(tokensAt({ tokens: 0, updatedAt: 0 }, 60_000, options)).toBe(3)
    expect(take({ tokens: 0, updatedAt: 0 }, 1000, options).allowed).toBe(true)
  })

  test('Retry-After arredonda para cima e respeita ritmos lentos', () => {
    const slow = { capacity: 1, refillPerMinute: 6 } // 1 ficha a cada 10 s
    const blocked = take({ tokens: 0.25, updatedAt: 0 }, 0, slow)
    expect(blocked.retryAfterSeconds).toBe(8) // faltam 0,75 ficha = 7,5 s
  })

  test('sem recarga, o bloqueio pede um minuto', () => {
    expect(take({ tokens: 0, updatedAt: 0 }, 0, { capacity: 1, refillPerMinute: 0 }).retryAfterSeconds).toBe(60)
  })

  test('relógio que volta não cria fichas', () => {
    expect(tokensAt({ tokens: 1, updatedAt: 5000 }, 1000, options)).toBe(1)
  })
})

describe('createRateLimiter', () => {
  test('cada cliente tem o próprio bucket', () => {
    const limiter = createRateLimiter({ ...options, now: () => 0 })
    for (let i = 0; i < 3; i++) expect(limiter.take('a').allowed).toBe(true)
    expect(limiter.take('a').allowed).toBe(false)
    expect(limiter.take('b').allowed).toBe(true)
  })

  test('a limpeza tira os clientes inativos', () => {
    let clock = 0
    const store = createMemoryStore({ maxEntries: 100 })
    const limiter = createRateLimiter({ ...options, store, sweepEvery: 3, now: () => clock })
    limiter.take('a')
    limiter.take('b')
    clock = 60_000 // os dois já recuperaram tudo
    limiter.take('c') // 3ª chamada: limpa antes de gravar c
    expect(store.size).toBe(1)
    expect(store.get('c')).toBeDefined()
  })

  test('acima do teto, descarta os usados há mais tempo', () => {
    const store = createMemoryStore({ maxEntries: 2 })
    const limiter = createRateLimiter({ ...options, store, maxEntries: 2, sweepEvery: 1000, now: () => 0 })
    limiter.take('a')
    limiter.take('b')
    limiter.take('a') // a passa a ser o mais recente
    limiter.take('c') // 3 entradas; a próxima chamada limpa
    limiter.take('d')
    expect(store.get('b')).toBeUndefined()
    expect(store.size).toBeLessThanOrEqual(3)
  })
})
