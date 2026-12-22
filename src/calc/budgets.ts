import { expenseCategories, type Category } from '../data/categories'
import { dayOfMonth, daysInMonth } from './dates'
import type { Entry } from './budget'

/** A monthly limit for one expense category. */
export interface Budget {
  id?: number
  /** a built-in category id ("groceries"…) or "custom-…" for one the user created */
  category: string
  name: string // shown to the user
  limit: number // cents
}

export const CUSTOM_PREFIX = 'custom-'
export const isBuiltIn = (category: string) => expenseCategories.some((c) => c.id === category)
export const isValidBudgetCategory = (category: string) => isBuiltIn(category) || (category.startsWith(CUSTOM_PREFIX) && category.length > CUSTOM_PREFIX.length)

export const newCustomCategory = () => `${CUSTOM_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** The expense categories to offer when registering: the built-in ones plus the ones the user created. */
export function expenseCategoriesFor(budgets: Budget[]): Category[] {
  const custom = budgets.filter((b) => !isBuiltIn(b.category)).map((b) => ({ id: b.category, label: b.name }))
  return [...expenseCategories, ...custom]
}

const normalise = (text: string) => text.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/**
 * Which category a typed name means: a built-in one with that name, one already budgeted,
 * or (if neither) a new custom one. `existing` is the budget that already has it, if any.
 */
export function resolveName(name: string, budgets: Budget[]): { category: string | null; existing: Budget | null } {
  const wanted = normalise(name)
  if (!wanted) return { category: null, existing: null }
  const existing = budgets.find((b) => normalise(b.name) === wanted) ?? null
  if (existing) return { category: existing.category, existing }
  const builtIn = expenseCategories.find((c) => normalise(c.label) === wanted)
  return { category: builtIn ? builtIn.id : null, existing: null }
}

export interface BudgetRow {
  budget: Budget
  spent: number
  left: number // negative when over the limit
  over: boolean
  /** share of the limit spent, 0–1 (capped at 1) */
  filled: number
  /** spending is running faster than the month */
  fast: boolean
}

/** Share of the month that has passed, counting today: 22 of 31 days → 0.71. */
export const monthProgress = (today: string) => dayOfMonth(today) / daysInMonth(today)

export function budgetRows(budgets: Budget[], entries: Entry[], today: string): BudgetRow[] {
  const progress = monthProgress(today)
  return budgets.map((budget) => {
    const spent = entries.filter((e) => e.type === 'expense' && e.category === budget.category).reduce((s, e) => s + e.amount, 0)
    return {
      budget,
      spent,
      left: budget.limit - spent,
      over: spent > budget.limit,
      filled: Math.min(1, spent / budget.limit),
      fast: spent / budget.limit > progress,
    }
  })
}

export function budgetTotals(rows: BudgetRow[]): { limit: number; left: number } {
  const limit = rows.reduce((s, r) => s + r.budget.limit, 0)
  const spent = rows.reduce((s, r) => s + r.spent, 0)
  return { limit, left: limit - spent }
}
