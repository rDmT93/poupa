import { describe, expect, it } from 'vitest'
import { budgetRows, budgetTotals, expenseCategoriesFor, isValidBudgetCategory, monthProgress, resolveName, type Budget } from './budgets'
import type { Entry } from './budget'

const budgets: Budget[] = [
  { id: 1, category: 'restaurants', name: 'Restaurantes', limit: 12000 },
  { id: 2, category: 'groceries', name: 'Supermercado', limit: 26000 },
  { id: 3, category: 'custom-abc1', name: 'Animais', limit: 3000 },
]
const entries: Entry[] = [
  { type: 'expense', amount: 10310, date: '2026-12-10', category: 'restaurants' },
  { type: 'expense', amount: 18820, date: '2026-12-12', category: 'groceries' },
  { type: 'expense', amount: 5000, date: '2026-12-12', category: 'health' }, // no budget
  { type: 'income', amount: 9999, date: '2026-12-12', category: 'restaurants' }, // income never counts
]

describe('budgetRows', () => {
  const rows = budgetRows(budgets, entries, '2026-12-22')

  it('sums the month’s expenses of each category (mock: 103,10 € of 120 €)', () => {
    expect(rows[0].spent).toBe(10310)
    expect(rows[0].left).toBe(1690)
    expect(rows[2].spent).toBe(0)
  })

  it('flags spending that outruns the month: day 22 of 31 is 71 %', () => {
    expect(monthProgress('2026-12-22')).toBeCloseTo(22 / 31)
    expect(rows[0].fast).toBe(true) // 86 % spent
    expect(rows[1].fast).toBe(true) // 72 % spent, just above 71 %
    expect(rows[2].fast).toBe(false)
  })

  it('over the limit', () => {
    const over = budgetRows([{ category: 'health', name: 'Saúde', limit: 4000 }], entries, '2026-12-22')[0]
    expect(over.over).toBe(true)
    expect(over.left).toBe(-1000)
    expect(over.filled).toBe(1)
  })

  it('totals only what has a budget', () => {
    expect(budgetTotals(rows)).toEqual({ limit: 41000, left: 41000 - 10310 - 18820 })
  })
})

describe('names and categories', () => {
  it('a built-in name maps to its category, ignoring case and accents', () => {
    expect(resolveName('saude', []).category).toBe('health')
    expect(resolveName(' TRANSPORTES ', []).category).toBe('transport')
  })

  it('an already budgeted name is found', () => {
    expect(resolveName('animais', budgets).existing?.id).toBe(3)
    expect(resolveName('Restaurantes', budgets).existing?.id).toBe(1)
  })

  it('an unknown name is a new custom category', () => {
    expect(resolveName('Prendas', budgets)).toEqual({ category: null, existing: null })
    expect(resolveName('  ', budgets)).toEqual({ category: null, existing: null })
  })

  it('registering offers the built-in categories plus the custom ones', () => {
    const list = expenseCategoriesFor(budgets)
    expect(list.at(-1)).toEqual({ id: 'custom-abc1', label: 'Animais' })
    expect(list).toHaveLength(8)
  })

  it('valid categories', () => {
    expect(isValidBudgetCategory('health')).toBe(true)
    expect(isValidBudgetCategory('custom-x')).toBe(true)
    expect(isValidBudgetCategory('custom-')).toBe(false)
    expect(isValidBudgetCategory('salary')).toBe(false)
  })
})
