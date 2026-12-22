import { calendarDays, monthMoneyFor, type BirdId, type Entry, type MonthBase } from './budget'
import { daysInMonth, daysOfMonth, monthOf } from './dates'

/** How a month ended, saved when the user closes it. `carry` is what flows into the next month (+ left over, − overspent). */
export interface MonthClosing {
  month: string // YYYY-MM
  delta: number // money for the month − spent, in cents
  carry: number
  /** set when the leftover was put into a goal instead of carried over */
  goalId?: number
}

/** A month ends "right" when it is off by no more than 1 €. */
export const CLOSE_MARGIN = 100

export type MonthResult = 'left' | 'right' | 'over'

export const resultFor = (delta: number): MonthResult => (delta > CLOSE_MARGIN ? 'left' : delta < -CLOSE_MARGIN ? 'over' : 'right')

/** "2026-12" shifted by n months. */
export function shiftMonth(month: string, n: number): string {
  const total = Number(month.slice(0, 4)) * 12 + (Number(month.slice(5, 7)) - 1) + n
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}

/** Months that ended since the app was started and have not been closed yet, oldest first. */
export function pendingMonths(startDate: string, today: string, closings: MonthClosing[]): string[] {
  const pending: string[] = []
  for (let m = monthOf(startDate); m < monthOf(today); m = shiftMonth(m, 1)) {
    if (!closings.some((c) => c.month === m)) pending.push(m)
  }
  return pending
}

/** What the previous month passed on to `month`. */
export const carriedInto = (month: string, closings: MonthClosing[]): number =>
  closings.find((c) => c.month === shiftMonth(month, -1))?.carry ?? 0

export type DayCounts = Record<'hoopoe' | 'sparrow' | 'kingfisher' | 'magpie', number>

export interface MonthSummary {
  money: number
  spent: number
  delta: number
  result: MonthResult
  days: DayCounts
}

/** The numbers shown when a month ends. `base` is that month's own base, carry-over included. */
export function summariseMonth(p: { base: MonthBase; entries: Entry[]; month: string; startDate: string }): MonthSummary {
  const first = `${p.month}-01`
  const days = daysOfMonth(first)
  const money = monthMoneyFor(p.base, p.entries)
  const spent = p.entries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0)
  const counts: DayCounts = { hoopoe: 0, sparrow: 0, kingfisher: 0, magpie: 0 }
  for (const d of calendarDays({ base: p.base, entries: p.entries, today: days[days.length - 1], startDate: p.startDate, days })) {
    const bird: BirdId | null = d.bird
    if (bird && bird in counts) counts[bird as keyof DayCounts]++
  }
  const delta = money - spent
  return { money, spent, delta, result: resultFor(delta), days: counts }
}

/** What flows into the next month. Only a leftover put into a goal does not. */
export const carryFor = (delta: number, intoGoal: boolean): number => (resultFor(delta) === 'left' && intoGoal ? 0 : delta)

/** The daily allowance a month starts with, given its base (before anything is spent). */
export const startingAllowance = (base: MonthBase, month: string): number =>
  Math.round(monthMoneyFor(base, []) / daysInMonth(`${month}-01`))
