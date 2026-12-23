import { describe, expect, test } from 'bun:test'
import { formatRelativeTime } from '../../app/utils/relative-time'

const base = Date.parse('2026-12-22T12:00:00.000Z')
const ago = (seconds: number) => new Date(base - seconds * 1000).toISOString()

describe('formatRelativeTime', () => {
  test.each([
    [0, 'agora'],
    [44, 'agora'],
    [60, 'há 1 min'],
    [25 * 60, 'há 25 min'],
    [2 * 3600, 'há 2 h']
  ])('%i s atrás vira "%s"', (seconds, expected) => {
    expect(formatRelativeTime(ago(seconds), base)).toBe(expected)
  })

  test('depois de um dia, mostra a data', () => {
    expect(formatRelativeTime('2026-12-20T12:00:00.000Z', base)).toBe('20/12/2026')
  })
})
