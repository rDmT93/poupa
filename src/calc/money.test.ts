import { describe, expect, it } from 'vitest'
import { daysLeftInMonth } from './dates'
import { formatEuros, formatEurosShort, parseEuros } from './money'

const plain = (s: string) => s.replace(/\u00a0/g, ' ')

describe('parseEuros', () => {
  it.each([
    ['1450', 145000],
    ['1.450', 145000],
    ['1.450,50', 145050],
    ['22,5', 2250],
    ['22.58', 2258],
    ['6,60 €', 660],
    ['0', 0],
  ])('%s → %i', (text, cents) => expect(parseEuros(text)).toBe(cents))

  it.each(['', 'abc', '1,234', '12,3,4'])('rejects "%s"', (t) => expect(parseEuros(t)).toBeNull())
})

describe('formatEuros', () => {
  it('uses a comma for decimals and a dot for thousands', () => {
    expect(plain(formatEuros(2258))).toBe('22,58 €')
    expect(plain(formatEuros(145000))).toBe('1.450,00 €')
  })
})

describe('daysLeftInMonth', () => {
  it('counts the day itself', () => {
    expect(daysLeftInMonth('2026-12-22')).toBe(10)
    expect(daysLeftInMonth('2026-12-01')).toBe(31)
    expect(daysLeftInMonth('2026-02-28')).toBe(1)
  })
})

describe('formatEurosShort', () => {
  it('drops the cents when there are none', () => {
    expect(plain(formatEurosShort(800))).toBe('8 €')
    expect(plain(formatEurosShort(145000))).toBe('1.450 €')
    expect(plain(formatEurosShort(4850))).toBe('48,50 €')
  })
})
