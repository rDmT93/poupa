import { dayOfMonth, monthOf } from './dates'
import type { Entry } from './budget'

export interface CategoryTotal {
  category: string // category id, '' when the expense has none
  total: number
}

export interface MonthTotals {
  income: number
  spent: number
  /** expenses by category, biggest first */
  categories: CategoryTotal[]
}

/**
 * Totals of the transactions dated in `month`. With `throughDay`, only days up to that day of the month
 * count (to compare a month that is still running with the same stretch of the previous one).
 */
export function monthTotals(entries: Entry[], month: string, throughDay?: number): MonthTotals {
  let income = 0
  let spent = 0
  const byCategory = new Map<string, number>()
  for (const e of entries) {
    if (monthOf(e.date) !== month) continue
    if (throughDay !== undefined && dayOfMonth(e.date) > throughDay) continue
    if (e.type === 'income') {
      income += e.amount
    } else {
      spent += e.amount
      const key = e.category ?? ''
      byCategory.set(key, (byCategory.get(key) ?? 0) + e.amount)
    }
  }
  const categories = [...byCategory.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category))
  return { income, spent, categories }
}

export interface CategoryRow {
  category: string
  total: number
  /** this month minus the previous one, in cents (the whole amount when the previous month had none) */
  change: number
  /** true when the previous month had nothing in this category */
  isNew: boolean
}

/** Every category spent in either month, with the change against the previous one; biggest of this month first. */
export function compareCategories(current: MonthTotals, previous: MonthTotals): CategoryRow[] {
  const before = new Map(previous.categories.map((c) => [c.category, c.total]))
  const now = new Map(current.categories.map((c) => [c.category, c.total]))
  const rows = [...new Set([...now.keys(), ...before.keys()])].map((category) => {
    const total = now.get(category) ?? 0
    const prev = before.get(category) ?? 0
    return { category, total, change: total - prev, isNew: prev === 0 && total > 0 }
  })
  return rows.sort((a, b) => b.total - a.total || Math.abs(b.change) - Math.abs(a.change) || a.category.localeCompare(b.category))
}
