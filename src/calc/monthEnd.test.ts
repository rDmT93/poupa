import { describe, expect, it } from 'vitest'
import type { Entry, MonthBase } from './budget'
import { carriedInto, carryFor, pendingMonths, resultFor, shiftMonth, startingAllowance, summariseMonth, type MonthClosing } from './monthEnd'

const base: MonthBase = { income: 145000, fixedBills: 59000, goals: 16000 } // 700 € for the month

describe('how a month ended', () => {
  it('mock: left over, right to within 1 €, overspent', () => {
    expect(resultFor(7540)).toBe('left')
    expect(resultFor(40)).toBe('right')
    expect(resultFor(100)).toBe('right')
    expect(resultFor(101)).toBe('left')
    expect(resultFor(-100)).toBe('right')
    expect(resultFor(-3100)).toBe('over')
  })

  it('a leftover goes to the next month unless put into a goal; shortfalls always carry', () => {
    expect(carryFor(7540, false)).toBe(7540)
    expect(carryFor(7540, true)).toBe(0)
    expect(carryFor(40, true)).toBe(40)
    expect(carryFor(-3100, true)).toBe(-3100)
  })
})

describe('months to close', () => {
  const closing = (month: string): MonthClosing => ({ month, delta: 0, carry: 0 })

  it('every finished month since the start that is not closed yet', () => {
    expect(pendingMonths('2026-10-15', '2026-12-22', [])).toEqual(['2026-10', '2026-11'])
    expect(pendingMonths('2026-10-15', '2026-12-22', [closing('2026-10')])).toEqual(['2026-11'])
  })

  it('nothing while still in the first month, or when all are closed', () => {
    expect(pendingMonths('2026-12-22', '2026-12-31', [])).toEqual([])
    expect(pendingMonths('2026-11-02', '2026-12-01', [closing('2026-11')])).toEqual([])
  })

  it('crosses the year', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
    expect(pendingMonths('2026-12-05', '2027-01-02', [])).toEqual(['2026-12'])
  })

  it('what the previous month passed on', () => {
    expect(carriedInto('2027-01', [{ month: '2026-12', delta: 7540, carry: 7540 }])).toBe(7540)
    expect(carriedInto('2027-02', [{ month: '2026-12', delta: 7540, carry: 7540 }])).toBe(0)
  })
})

describe('summariseMonth', () => {
  const spend = (date: string, amount: number): Entry => ({ type: 'expense', amount, date, category: 'groceries' })

  it('mock: spent 624,60 € of 700 € leaves 75,40 €', () => {
    const entries = [spend('2026-12-02', 20000), spend('2026-12-03', 400), spend('2026-12-10', 42060)]
    const s = summariseMonth({ base, entries, month: '2026-12', startDate: '2026-12-01' })
    expect(s.money).toBe(70000)
    expect(s.spent).toBe(62460)
    expect(s.delta).toBe(7540)
    expect(s.result).toBe('left')
  })

  it('counts every tracked day under a bird', () => {
    const entries = [spend('2026-12-02', 20000), spend('2026-12-03', 400), spend('2026-12-10', 1000)]
    const s = summariseMonth({ base, entries, month: '2026-12', startDate: '2026-12-01' })
    const total = s.days.hoopoe + s.days.sparrow + s.days.kingfisher + s.days.magpie
    expect(total).toBe(31)
    expect(s.days.sparrow).toBe(1) // only the 4 € day; 10 € is over a quarter of that day's allowance
    expect(s.days.magpie).toBeGreaterThanOrEqual(1)
  })

  it('days before the app was started are not counted', () => {
    const s = summariseMonth({ base, entries: [], month: '2026-12', startDate: '2026-12-22' })
    expect(s.days.hoopoe).toBe(10)
  })

  it('what was carried in is part of the money', () => {
    const s = summariseMonth({ base: { ...base, carriedOver: -3100 }, entries: [], month: '2027-01', startDate: '2026-12-01' })
    expect(s.money).toBe(66900)
  })
})

describe('next month’s starting allowance', () => {
  it('mock: 700 € ÷ 31 = 22,58 €; minus 31 € carried = 669 € ÷ 31 = 21,58 €', () => {
    expect(startingAllowance(base, '2027-01')).toBe(2258)
    expect(startingAllowance({ ...base, carriedOver: -3100 }, '2027-01')).toBe(2158)
  })
})
