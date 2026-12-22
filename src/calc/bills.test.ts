import { describe, expect, it } from 'vitest'
import {
  dueItems, fixedBillsTotal, forecast, formReserve, isDueIn, dueDate, monthlyReserve, nextForecast, paymentEffectPerDay,
  type Bill, type Payment,
} from './bills'

const rent: Bill = { id: 1, name: 'Renda', kind: 'fixed', amount: 42000, invoices: [], frequency: 'monthly', day: 1, month: 0 }
const power: Bill = { id: 2, name: 'Eletricidade', kind: 'variable', amount: 0, invoices: [4400, 5100, 4900], frequency: 'monthly', day: 28, month: 0 }
const insurance: Bill = { id: 3, name: 'Seguro', kind: 'fixed', amount: 36000, invoices: [], frequency: 'yearly', day: 15, month: 2 }
const gym: Bill = { id: 4, name: 'Trimestral', kind: 'fixed', amount: 9000, invoices: [], frequency: 'quarterly', day: 5, month: 1 }

describe('forecast', () => {
  it('fixed bills use their value', () => expect(forecast(rent, [])).toBe(42000))

  it('variable bills average the initial invoices (mock: 44, 51, 49 → 48 €)', () => {
    expect(forecast(power, [])).toBe(4800)
  })

  it('payments join the average, and the current month is ignored when asked', () => {
    const paid: Payment[] = [{ billId: 2, month: '2026-12', amount: 5340, paidOn: '2026-12-22' }]
    expect(forecast(power, paid)).toBe(Math.round((4400 + 5100 + 4900 + 5340) / 4))
    expect(forecast(power, paid, '2026-12')).toBe(4800)
  })

  it('only the last 12 values count', () => {
    const many: Payment[] = Array.from({ length: 12 }, (_, i) => ({
      billId: 2, month: `2025-${String(i + 1).padStart(2, '0')}`, amount: 10000, paidOn: '2025-01-01',
    }))
    expect(forecast(power, many)).toBe(10000)
  })
})

describe('when bills fall due', () => {
  it('monthly always; quarterly every 3 months from its month; yearly once', () => {
    expect([0, 5, 11].every((m) => isDueIn(rent, m))).toBe(true)
    expect([1, 4, 7, 10].every((m) => isDueIn(gym, m))).toBe(true)
    expect(isDueIn(gym, 11)).toBe(false)
    expect([...Array(12).keys()].filter((m) => isDueIn(insurance, m))).toEqual([2])
  })

  it('day 31 becomes the last day of short months', () => {
    expect(dueDate({ ...rent, day: 31 }, '2026-02-10')).toBe('2026-02-28')
    expect(dueDate({ ...rent, day: 31 }, '2026-12-10')).toBe('2026-12-31')
  })
})

describe('monthlyReserve', () => {
  it('monthly bills reserve their forecast, then what was actually paid', () => {
    expect(monthlyReserve(power, [], '2026-12')).toBe(4800)
    const paid: Payment[] = [{ billId: 2, month: '2026-12', amount: 5340, paidOn: '2026-12-22' }]
    expect(monthlyReserve(power, paid, '2026-12')).toBe(5340)
  })

  it('yearly and quarterly bills are spread over their months', () => {
    expect(monthlyReserve(insurance, [], '2026-12')).toBe(3000)
    expect(monthlyReserve(gym, [], '2026-12')).toBe(3000)
  })

  it('a yearly bill paid above its forecast hits the month it is paid', () => {
    const paid: Payment[] = [{ billId: 3, month: '2026-03', amount: 40000, paidOn: '2026-03-15' }]
    expect(monthlyReserve(insurance, paid, '2026-03')).toBe(3000 + 4000)
    expect(monthlyReserve(insurance, paid, '2026-04')).toBe(3000)
  })

  it('sums every bill', () => {
    expect(fixedBillsTotal([rent, power], [], '2026-12')).toBe(42000 + 4800)
  })
})

describe('dueItems', () => {
  it('lists the bills of this month in payment order, marking paid ones', () => {
    const paid: Payment[] = [{ id: 9, billId: 1, month: '2026-12', amount: 42000, paidOn: '2026-12-01' }]
    const items = dueItems([power, rent, insurance, gym], paid, '2026-12-22')
    expect(items.map((i) => [i.bill.name, i.date, !!i.payment])).toEqual([
      ['Renda', '2026-12-01', true],
      ['Eletricidade', '2026-12-28', false],
    ])
  })
})

describe('forms and payments', () => {
  it('reserve while creating a bill', () => {
    expect(formReserve({ kind: 'fixed', amount: 36000, invoices: [], frequency: 'yearly' })).toBe(3000)
    expect(formReserve({ kind: 'variable', amount: 0, invoices: [4400, 5100, 4900], frequency: 'monthly' })).toBe(4800)
  })

  it('mock: paying 53.40 € instead of 48 € with 10 days left costs 0.60 € a day', () => {
    expect(paymentEffectPerDay(4800, 5340, 10)).toBe(60)
    expect(paymentEffectPerDay(4800, 4200, 1)).toBeNull()
  })

  it('next forecast includes the new payment', () => {
    expect(nextForecast(power, [], '2026-12', 5340)).toBe(Math.round((4400 + 5100 + 4900 + 5340) / 4))
  })
})
