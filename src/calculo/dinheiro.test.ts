import { describe, expect, it } from 'vitest'
import { diasQueFaltam } from './datas'
import { formatarEuros, lerEuros } from './dinheiro'

const normal = (s: string) => s.replace(/\u00a0/g, ' ')

describe('lerEuros', () => {
  it.each([
    ['1450', 145000],
    ['1.450', 145000],
    ['1.450,50', 145050],
    ['22,5', 2250],
    ['22.58', 2258],
    ['6,60 €', 660],
    ['0', 0],
  ])('%s → %i', (texto, cent) => expect(lerEuros(texto)).toBe(cent))

  it.each(['', 'abc', '1,234', '12,3,4'])('rejeita "%s"', (t) => expect(lerEuros(t)).toBeNull())
})

describe('formatarEuros', () => {
  it('usa vírgula e agrupa milhares', () => {
    expect(normal(formatarEuros(2258))).toBe('22,58 €')
    expect(normal(formatarEuros(145000))).toBe('1.450,00 €')
  })
})

describe('diasQueFaltam', () => {
  it('conta o próprio dia', () => {
    expect(diasQueFaltam('2026-12-22')).toBe(10)
    expect(diasQueFaltam('2026-12-01')).toBe(31)
    expect(diasQueFaltam('2026-02-28')).toBe(1)
  })
})
