import { monthIndexOf, yearOf } from './dates'

export type GoalBirdId = 'bee-eater' | 'jay' | 'kingfisher' | 'sparrow' | 'owl' | 'eagle' | 'cuckoo'
export type GoalType = 'saving' | 'investment'

export interface Goal {
  id?: number
  name: string
  type: GoalType
  /** cents to reach (savings only; 0 for an investment, which has no target) */
  target: number
  /** cents held now: what was put in (plus, for old investments, the value the user last typed) */
  saved: number
  /** cents actually put in (investments only; 0 for savings) */
  invested: number
  /** cents set aside each month */
  monthly: number
  /** expected annual return in percent (optional for savings, 0 if none) */
  rate: number
  bird: GoalBirdId
  /** a saving goal that is a debt being paid off (only set when true) */
  debt?: true
}

/**
 * 'monthly': the month's regular deposit (the default for records made before kinds existed);
 * 'extra': an ad hoc deposit, any number a month; 'skip': this month's regular deposit is ignored (amount 0).
 */
export type DepositKind = 'monthly' | 'extra' | 'skip'

export interface Deposit {
  id?: number
  goalId: number
  month: string // YYYY-MM
  amount: number // cents put in (0 for a skipped month)
  kind?: DepositKind
  date?: string // YYYY-MM-DD the entry was made; older records only have the month
}

/** The day a deposit shows under in the movements list (older records, with no day, fall on the 1st). */
export const depositDate = (d: Deposit): string => d.date ?? `${d.month}-01`

export const depositKind = (d: Deposit): DepositKind => d.kind ?? 'monthly'

export const GOAL_BIRDS: GoalBirdId[] = ['bee-eater', 'jay', 'kingfisher', 'sparrow', 'owl', 'eagle', 'cuckoo']

/** The bird of a goal is fixed by its kind: acorns (jay) for savings, cuckoo for debts, eagle for investments. */
export const goalBirdFor = (type: GoalType, debt: boolean): GoalBirdId =>
  type === 'investment' ? 'eagle' : debt ? 'cuckoo' : 'jay'
export const MAX_GOAL_MONTHS = 720 // 60 years

/** A saving goal can be set up to 5 years ahead; an investment is projected up to 10 years ahead. */
export const MAX_SAVING_MONTHS = 60
export const MAX_PROJECTION_YEARS = 10

export const monthlyRate = (annualPercent: number) => Math.pow(1 + annualPercent / 100, 1 / 12) - 1

export interface PlanInput {
  target: number
  start: number // cents already there
  ratePct: number
  months: number
}

/** What has to be set aside each month to reach `target` in `months` (deposits at the end of each month). */
export function monthlyNeeded({ target, start, ratePct, months }: PlanInput): number {
  if (months <= 0) return 0
  const i = monthlyRate(ratePct)
  const grow = Math.pow(1 + i, months)
  const need = target - start * grow
  const m = i > 0 ? (need * i) / (grow - 1) : need / months
  return Math.max(0, Math.ceil(m - 1e-6))
}

/** How much of the final value comes from returns rather than deposits. */
export function returnsPart({ start, ratePct, months }: PlanInput, monthly: number): number {
  const i = monthlyRate(ratePct)
  const grow = Math.pow(1 + i, months)
  const end = start * grow + (i > 0 ? (monthly * (grow - 1)) / i : monthly * months)
  return Math.max(0, Math.round(end - start - monthly * months))
}

/**
 * What an investment is expected to hold after `years` more years, if the forecast holds:
 * what it holds now plus a deposit at the end of each month, compounding at the monthly rate.
 */
export function projectInvestment(p: { saved: number; monthly: number; ratePct: number; years: number }): {
  value: number
  put: number
  returns: number
} {
  const n = p.years * 12
  const i = monthlyRate(p.ratePct)
  const grow = Math.pow(1 + i, n)
  const value = Math.round(p.saved * grow + (i > 0 ? (p.monthly * (grow - 1)) / i : p.monthly * n))
  const put = p.saved + p.monthly * n
  return { value, put, returns: Math.max(0, value - put) }
}

/** Deposits still needed to reach the target: 0 if already there, null if it would take over 60 years. */
export function depositsToReach(g: Pick<Goal, 'saved' | 'target' | 'monthly' | 'rate'>): number | null {
  if (g.saved >= g.target) return 0
  const i = monthlyRate(g.rate)
  let value = g.saved
  for (let n = 1; n <= MAX_GOAL_MONTHS; n++) {
    value = value * (1 + i) + g.monthly
    if (value >= g.target - 0.001) return n
  }
  return null
}

/**
 * The month (as an offset from `today`'s month) in which the goal is reached.
 * If this month's deposit is already handled (made or ignored), the next one is next month.
 */
export function reachOffset(g: Pick<Goal, 'saved' | 'target' | 'monthly' | 'rate'>, handledThisMonth: boolean): number | 'reached' | null {
  const n = depositsToReach(g)
  if (n === null) return null
  if (n === 0) return 'reached'
  return n - 1 + (handledThisMonth ? 1 : 0)
}

export const monthIndexPlus = (today: string, offset: number) => {
  const k = monthIndexOf(today) + offset
  return { monthIndex: k % 12, year: yearOf(today) + Math.floor(k / 12) }
}

const ofGoalIn = (deposits: Deposit[], goalId: number | undefined, month: string) =>
  deposits.filter((d) => d.goalId === goalId && d.month === month)

/** This month's regular deposit was made. */
export const isDoneIn = (deposits: Deposit[], goalId: number | undefined, month: string) =>
  ofGoalIn(deposits, goalId, month).some((d) => depositKind(d) === 'monthly')

/** This month's regular deposit was ignored. */
export const isSkippedIn = (deposits: Deposit[], goalId: number | undefined, month: string) =>
  ofGoalIn(deposits, goalId, month).some((d) => depositKind(d) === 'skip')

/** Made or ignored: nothing more is expected of the goal this month. */
export const isHandledIn = (deposits: Deposit[], goalId: number | undefined, month: string) =>
  isDoneIn(deposits, goalId, month) || isSkippedIn(deposits, goalId, month)

/** Ad hoc deposits made this month. */
export const extrasIn = (deposits: Deposit[], goalId: number | undefined, month: string) =>
  ofGoalIn(deposits, goalId, month).filter((d) => depositKind(d) === 'extra')

/**
 * What the goals take out of the month's money: the regular amount (nothing if the month was ignored,
 * and nothing for a saving goal already reached unless its deposit was made) plus any ad hoc deposits.
 */
export function goalsReserve(goals: Goal[], deposits: Deposit[], month: string): number {
  return goals.reduce((sum, g) => {
    const extra = extrasIn(deposits, g.id, month).reduce((s, d) => s + d.amount, 0)
    const reached = g.type === 'saving' && g.saved >= g.target && !isDoneIn(deposits, g.id, month)
    const regular = isSkippedIn(deposits, g.id, month) || reached ? 0 : g.monthly
    return sum + regular + extra
  }, 0)
}

/** What was actually put into the goals this month (regular and ad hoc deposits). */
export function doneTotal(goals: Goal[], deposits: Deposit[], month: string): number {
  return deposits.filter((d) => d.month === month && goals.some((g) => g.id === d.goalId)).reduce((s, d) => s + d.amount, 0)
}

/** How many of the 10 birds are in colour. */
export function filledBirds(saved: number, target: number): number {
  if (target <= 0) return 0
  return Math.max(0, Math.min(10, Math.floor((saved / target) * 10 + 0.001)))
}

export const parsePercent = (text: string): number => {
  const n = parseFloat(text.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : 0
}
