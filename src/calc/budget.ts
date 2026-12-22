import { todayAllowance } from './allowance'
import { daysLeftInMonth, monthIndexOf, monthOf } from './dates'

/** What the app needs to know about a transaction to do budget maths. */
export interface Entry {
  type: 'expense' | 'income'
  amount: number // cents
  date: string // YYYY-MM-DD
  category?: string
}

/** Expected money for the month before any transaction is registered. */
export interface MonthBase {
  income: number
  fixedBills: number
  goals: number
  /** what the previous month left over (+) or overspent (−) */
  carriedOver?: number
}

export type BirdId = 'hoopoe' | 'sparrow' | 'kingfisher' | 'magpie' | 'hen'

/** Share of the day's allowance that still counts as "small" spending (sparrow). */
export const SPARROW_SHARE = 0.25

/** Spending up to this much in a day counts as "small" (sparrow): a quarter of that day's allowance (decided by Ricardo, 22 Dec 2026). */
export const sparrowLimit = (allowance: number) => Math.max(0, Math.round(allowance * SPARROW_SHARE))

const sum = (entries: Entry[]) => entries.reduce((total, e) => total + e.amount, 0)

/**
 * Money for the month. An income registered as "salary" replaces the expected income
 * (so it is not counted twice); any other income is extra money.
 */
export function monthMoneyFor(base: MonthBase, entries: Entry[]): number {
  const incomes = entries.filter((e) => e.type === 'income')
  const salaries = incomes.filter((e) => e.category === 'salary')
  const others = incomes.filter((e) => e.category !== 'salary')
  const income = salaries.length > 0 ? sum(salaries) : base.income
  return income + sum(others) - base.fixedBills - base.goals + (base.carriedOver ?? 0)
}

export const spentBefore = (entries: Entry[], date: string) =>
  sum(entries.filter((e) => e.type === 'expense' && e.date < date))

export const spentOn = (entries: Entry[], date: string) =>
  sum(entries.filter((e) => e.type === 'expense' && e.date === date))

export function birdFor(p: { type: Entry['type']; amount: number; dayTotal: number; allowance: number }): BirdId {
  if (p.type === 'income') return 'hen'
  if (p.amount === 0) return 'hoopoe'
  if (p.dayTotal <= sparrowLimit(p.allowance)) return 'sparrow'
  if (p.dayTotal <= p.allowance) return 'kingfisher'
  return 'magpie'
}

export type Preview =
  | { kind: 'previous-month'; month: number; bird: BirdId }
  | { kind: 'income'; month: number; tomorrow: number | null; bird: BirdId }
  | {
      kind: 'expense'
      when: 'today' | 'earlier'
      leftToday: number
      dayTotal: number
      tomorrow: number | null
      exceedsMonth: boolean
      bird: BirdId
    }

/**
 * What registering this amount would do, shown while the user types.
 * `entries` are this month's transactions already saved; `date` is the day chosen.
 */
export function previewRegistration(p: {
  type: Entry['type']
  amount: number
  category?: string
  date: string
  today: string
  base: MonthBase
  entries: Entry[]
}): Preview {
  const { type, amount, date, today, base } = p
  const daysLeft = daysLeftInMonth(today)

  if (monthOf(date) !== monthOf(today)) {
    const money = monthMoneyFor(base, p.entries)
    const allowance = todayAllowance(money, spentBefore(p.entries, today), daysLeft)
    return {
      kind: 'previous-month',
      month: monthIndexOf(date),
      bird: birdFor({ type, amount, dayTotal: amount, allowance }),
    }
  }

  const all: Entry[] = [...p.entries, { type, amount, date, category: p.category }]
  const money = monthMoneyFor(base, all)
  const before = spentBefore(all, today)
  const spentToday = spentOn(all, today)
  const remaining = money - before - spentToday
  const tomorrow = daysLeft > 1 ? Math.round(remaining / (daysLeft - 1)) : null

  if (type === 'income') {
    return { kind: 'income', month: monthIndexOf(today), tomorrow, bird: 'hen' }
  }

  const dayTotal = spentOn(all, date)
  const allowanceThatDay = todayAllowance(money, spentBefore(all, date), daysLeftInMonth(date))
  return {
    kind: 'expense',
    when: date === today ? 'today' : 'earlier',
    leftToday: todayAllowance(money, before, daysLeft) - spentToday,
    dayTotal,
    tomorrow,
    exceedsMonth: remaining < 0,
    bird: birdFor({ type, amount, dayTotal, allowance: allowanceThatDay }),
  }
}

export interface TodaySummary {
  allowance: number // today's allowance (folga)
  spentToday: number
  leftToday: number // can be negative
  remaining: number // money left for the month, counting what was spent today
  daysLeft: number
  tomorrow: number | null // allowance from tomorrow on
  bird: BirdId
}

export function todaySummary(base: MonthBase, entries: Entry[], today: string): TodaySummary {
  const money = monthMoneyFor(base, entries)
  const daysLeft = daysLeftInMonth(today)
  const allowance = todayAllowance(money, spentBefore(entries, today), daysLeft)
  const spentToday = spentOn(entries, today)
  const remaining = money - spentBefore(entries, today) - spentToday
  return {
    allowance,
    spentToday,
    leftToday: allowance - spentToday,
    remaining,
    daysLeft,
    tomorrow: daysLeft > 1 ? Math.round(remaining / (daysLeft - 1)) : null,
    bird: birdFor({ type: 'expense', amount: spentToday, dayTotal: spentToday, allowance }),
  }
}

export interface CalendarDay {
  iso: string
  /** 'tracked' = today or before (shows a bird); 'future' = still to come; 'untracked' = before the app was started */
  state: 'tracked' | 'future' | 'untracked'
  spent: number
  /** the allowance that day had (tracked) or is expected to have (future) */
  allowance: number
  bird: BirdId | null
}

/** One entry per day of the month of `today`, for the calendar. */
export function calendarDays(p: {
  base: MonthBase
  entries: Entry[]
  today: string
  startDate: string
  days: string[] // every ISO date of the month
}): CalendarDay[] {
  const { base, entries, today, startDate } = p
  const money = monthMoneyFor(base, entries)
  const summary = todaySummary(base, entries, today)
  return p.days.map((iso) => {
    if (iso > today) {
      return { iso, state: 'future', spent: 0, allowance: summary.tomorrow ?? 0, bird: null }
    }
    const spent = spentOn(entries, iso)
    const allowance = todayAllowance(money, spentBefore(entries, iso), daysLeftInMonth(iso))
    if (iso < startDate) return { iso, state: 'untracked', spent, allowance, bird: null }
    return { iso, state: 'tracked', spent, allowance, bird: birdFor({ type: 'expense', amount: spent, dayTotal: spent, allowance }) }
  })
}
