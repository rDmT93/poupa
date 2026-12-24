import { describe, expect, it } from 'vitest'
import type { Entry } from './budget'
import { compareCategories, monthTotals } from './summary'

const entries: Entry[] = [
  { type: 'income', amount: 150000, date: '2026-12-01', category: 'salary' },
  { type: 'expense', amount: 3000, date: '2026-12-03', category: 'groceries' },
  { type: 'expense', amount: 2000, date: '2026-12-10', category: 'groceries' },
  { type: 'expense', amount: 1500, date: '2026-12-10', category: 'leisure' },
  { type: 'expense', amount: 700, date: '2026-12-20' },
  { type: 'expense', amount: 4000, date: '2026-11-05', category: 'groceries' },
  { type: 'expense', amount: 9000, date: '2026-11-25', category: 'home' },
  { type: 'income', amount: 140000, date: '2026-11-01', category: 'salary' },
]

describe('monthTotals', () => {
  it('sums income and expenses of the month, categories biggest first', () => {
    const t = monthTotals(entries, '2026-12')
    expect(t.income).toBe(150000)
    expect(t.spent).toBe(7200)
    expect(t.categories).toEqual([
      { category: 'groceries', total: 5000 },
      { category: 'leisure', total: 1500 },
      { category: '', total: 700 },
    ])
  })

  it('can stop at a day of the month', () => {
    const t = monthTotals(entries, '2026-11', 10)
    expect(t.spent).toBe(4000)
    expect(t.income).toBe(140000)
  })

  it('is empty for a month with nothing', () => {
    expect(monthTotals(entries, '2026-10')).toEqual({ income: 0, spent: 0, categories: [] })
  })
})

describe('compareCategories', () => {
  it('shows the change, new categories and categories that dropped to nothing', () => {
    const rows = compareCategories(monthTotals(entries, '2026-12'), monthTotals(entries, '2026-11'))
    expect(rows.find((r) => r.category === 'groceries')).toMatchObject({ total: 5000, change: 1000, isNew: false })
    expect(rows.find((r) => r.category === 'leisure')).toMatchObject({ total: 1500, change: 1500, isNew: true })
    expect(rows.find((r) => r.category === 'home')).toMatchObject({ total: 0, change: -9000, isNew: false })
    expect(rows[0].category).toBe('groceries')
  })
})
