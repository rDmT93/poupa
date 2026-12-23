import { describe, expect, it } from 'vitest'
import { incomeDate, incomeMonthsDue } from './monthlyIncome'

describe('incomeMonthsDue', () => {
  it('starts at the month of the start date when nothing was handled yet', () => {
    expect(incomeMonthsDue('2026-10-15', '2026-12-22', null)).toEqual(['2026-10', '2026-11', '2026-12'])
  })

  it('only lists the months after the last one handled', () => {
    expect(incomeMonthsDue('2026-10-15', '2026-12-22', '2026-11')).toEqual(['2026-12'])
  })

  it('lists nothing when this month was already handled', () => {
    expect(incomeMonthsDue('2026-10-15', '2026-12-22', '2026-12')).toEqual([])
  })

  it('lists nothing when the start date is still to come', () => {
    expect(incomeMonthsDue('2027-01-05', '2026-12-22', null)).toEqual([])
  })

  it('crosses the year', () => {
    expect(incomeMonthsDue('2026-12-01', '2027-02-03', '2026-12')).toEqual(['2027-01', '2027-02'])
  })

  it('never goes back before the start month', () => {
    expect(incomeMonthsDue('2026-12-10', '2026-12-22', '2026-08')).toEqual(['2026-12'])
  })
})

describe('incomeDate', () => {
  it('is the 1st of the month', () => {
    expect(incomeDate('2026-11', '2026-10-15')).toBe('2026-11-01')
  })

  it('is the start date in the first month', () => {
    expect(incomeDate('2026-10', '2026-10-15')).toBe('2026-10-15')
  })
})
