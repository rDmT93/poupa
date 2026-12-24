import type { Bill, Payment } from './bills'
import { isValidBudgetCategory, type Budget } from './budgets'
import type { MonthClosing } from './monthEnd'
import { GOAL_BIRDS, type Deposit, type DepositKind, type Goal, type GoalBirdId } from './goals'
import { isValidISODate } from './dates'

/** The backup file: everything the app stores, as plain JSON. */
export interface BackupTransaction {
  type: 'expense' | 'income'
  amount: number // cents
  date: string // YYYY-MM-DD
  category?: string
  note?: string
  auto?: true // the monthly income the app added by itself
}

export type BackupBill = Required<Pick<Bill, 'id'>> & Omit<Bill, 'id'>
export type BackupPayment = Omit<Payment, 'id'> & { id: number }

export type BackupGoal = Required<Pick<Goal, 'id'>> & Omit<Goal, 'id'>
export type BackupDeposit = Omit<Deposit, 'id'> & { id: number }

export type BackupBudget = Required<Pick<Budget, 'id'>> & Omit<Budget, 'id'>

export type BackupClosing = MonthClosing

export interface Backup {
  app: 'poupa'
  version: 7
  exportedAt: string // ISO timestamp
  /** `incomeAddedThrough`: last month whose automatic income entry was handled (so a deleted one does not come back) */
  setup: { income: number; startDate: string; incomeAddedThrough?: string }
  transactions: BackupTransaction[]
  bills: BackupBill[]
  payments: BackupPayment[]
  goals: BackupGoal[]
  deposits: BackupDeposit[]
  budgets: BackupBudget[]
  closings: BackupClosing[]
}

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024
const MAX_ITEMS = 100_000

export function buildBackup(
  setup: Backup['setup'],
  transactions: BackupTransaction[],
  bills: BackupBill[],
  payments: BackupPayment[],
  goals: BackupGoal[],
  deposits: BackupDeposit[],
  budgets: BackupBudget[],
  closings: BackupClosing[],
  now: Date,
): Backup {
  return {
    app: 'poupa',
    version: 7,
    exportedAt: now.toISOString(),
    setup: { income: setup.income, startDate: setup.startDate, ...(setup.incomeAddedThrough ? { incomeAddedThrough: setup.incomeAddedThrough } : {}) },
    transactions: transactions.map((t) => ({
      type: t.type,
      amount: t.amount,
      date: t.date,
      ...(t.category ? { category: t.category } : {}),
      ...(t.note ? { note: t.note } : {}),
      ...(t.auto ? { auto: true as const } : {}),
    })),
    bills: bills.map((b) => ({
      id: b.id, name: b.name, kind: b.kind, amount: b.amount, invoices: b.invoices,
      frequency: b.frequency, day: b.day, month: b.month,
    })),
    payments: payments.map((p) => ({ id: p.id, billId: p.billId, month: p.month, amount: p.amount, paidOn: p.paidOn })),
    goals: goals.map((g) => ({
      id: g.id, name: g.name, type: g.type, target: g.target, saved: g.saved, invested: g.invested,
      monthly: g.monthly, rate: g.rate, bird: g.bird, ...(g.debt ? { debt: true as const } : {}),
    })),
    deposits: deposits.map((d) => ({
      id: d.id, goalId: d.goalId, month: d.month, amount: d.amount, ...(d.kind ? { kind: d.kind } : {}), ...(d.date ? { date: d.date } : {}),
    })),
    budgets: budgets.map((b) => ({ id: b.id, category: b.category, name: b.name, limit: b.limit })),
    closings: closings.map((x) => ({ month: x.month, delta: x.delta, carry: x.carry, ...(x.goalId !== undefined ? { goalId: x.goalId } : {}) })),
  }
}

export function backupFileName(isoDate: string): string {
  return `poupa-copia-${isoDate}.json`
}

export type BackupError = 'too-large' | 'not-json' | 'not-poupa' | 'version' | 'setup' | 'transactions' | 'bills' | 'payments' | 'goals' | 'deposits' | 'budgets' | 'closings' | 'goals' | 'deposits'
export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: BackupError }

const isCents = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 1e11
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
const optionalText = (v: unknown, max: number) => v === undefined || (typeof v === 'string' && v.length <= max)
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function parseBill(raw: unknown): BackupBill | null {
  if (!isObject(raw)) return null
  const { id, name, kind, amount, invoices, frequency, day, month } = raw
  if (
    !isInt(id, 1, 1e9) ||
    typeof name !== 'string' || name.length < 1 || name.length > 60 ||
    (kind !== 'fixed' && kind !== 'variable') ||
    !isInt(amount, 0, 1e11) ||
    (kind === 'fixed' && amount === 0) ||
    !Array.isArray(invoices) || invoices.length > 12 || !invoices.every(isCents) ||
    (frequency !== 'monthly' && frequency !== 'quarterly' && frequency !== 'yearly') ||
    !isInt(day, 1, 31) ||
    !isInt(month, 0, 11)
  ) return null
  return { id, name, kind, amount, invoices: invoices as number[], frequency, day, month }
}

function parsePayment(raw: unknown, billIds: Set<number>): BackupPayment | null {
  if (!isObject(raw)) return null
  const { id, billId, month, amount, paidOn } = raw
  if (
    !isInt(id, 1, 1e9) ||
    !isInt(billId, 1, 1e9) || !billIds.has(billId) ||
    typeof month !== 'string' || !isValidISODate(`${month}-01`) ||
    !isCents(amount) ||
    !isValidISODate(paidOn)
  ) return null
  return { id, billId, month, amount, paidOn }
}

function parseGoal(raw: unknown): BackupGoal | null {
  if (!isObject(raw)) return null
  const { id, name, type, target, saved, invested, monthly, rate, bird, debt } = raw
  if (
    !isInt(id, 1, 1e9) ||
    typeof name !== 'string' || name.length < 1 || name.length > 60 ||
    (type !== 'saving' && type !== 'investment') ||
    // an investment has no target; a saving goal needs one
    !(type === 'investment' ? isInt(target, 0, 1e11) : isCents(target)) ||
    !isInt(saved, 0, 1e11) || !isInt(invested, 0, 1e11) || !isInt(monthly, 0, 1e11) ||
    typeof rate !== 'number' || !(rate >= 0 && rate <= 100) ||
    typeof bird !== 'string' || !GOAL_BIRDS.includes(bird as GoalBirdId) ||
    (debt !== undefined && (debt !== true || type !== 'saving'))
  ) return null
  return { id, name, type, target: target as number, saved, invested, monthly, rate, bird: bird as GoalBirdId, ...(debt ? { debt: true as const } : {}) }
}

function parseDeposit(raw: unknown, goalIds: Set<number>): BackupDeposit | null {
  if (!isObject(raw)) return null
  const { id, goalId, month, amount, kind, date } = raw
  if (
    !isInt(id, 1, 1e9) ||
    !isInt(goalId, 1, 1e9) || !goalIds.has(goalId) ||
    typeof month !== 'string' || !isValidISODate(`${month}-01`) ||
    (date !== undefined && !isValidISODate(date)) ||
    (kind !== undefined && kind !== 'monthly' && kind !== 'extra' && kind !== 'skip') ||
    // an ignored month puts nothing in; every other deposit is a positive amount
    !(kind === 'skip' ? amount === 0 : isCents(amount))
  ) return null
  return { id, goalId, month, amount: amount as number, ...(kind !== undefined ? { kind: kind as DepositKind } : {}), ...(date !== undefined ? { date: date as string } : {}) }
}

function parseBudget(raw: unknown): BackupBudget | null {
  if (!isObject(raw)) return null
  const { id, category, name, limit } = raw
  if (
    !isInt(id, 1, 1e9) ||
    typeof category !== 'string' || category.length > 40 || !isValidBudgetCategory(category) ||
    typeof name !== 'string' || name.length < 1 || name.length > 40 ||
    !isCents(limit)
  ) return null
  return { id, category, name, limit }
}

function parseClosing(raw: unknown, goalIds: Set<number>): BackupClosing | null {
  if (!isObject(raw)) return null
  const { month, delta, carry, goalId } = raw
  if (
    typeof month !== 'string' || !isValidISODate(`${month}-01`) ||
    !isInt(delta, -1e11, 1e11) || !isInt(carry, -1e11, 1e11) ||
    (goalId !== undefined && (!isInt(goalId, 1, 1e9) || !goalIds.has(goalId)))
  ) return null
  return { month, delta, carry, ...(goalId !== undefined ? { goalId } : {}) }
}

/**
 * Reads a backup file's text and checks everything before the app touches its own data.
 * Only known fields are kept, so a hand-edited file cannot smuggle anything else in.
 * Older files (version 1 has no bills, 2 no goals, 3 no budgets, 4 no month closings, 5 no deposit kinds, 6 no deposit dates) are still accepted.
 */
export function parseBackup(text: string): ParseResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, error: 'too-large' }

  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'not-json' }
  }
  if (!isObject(data)) return { ok: false, error: 'not-poupa' }
  const file = data
  if (file.app !== 'poupa') return { ok: false, error: 'not-poupa' }
  if (file.version !== 1 && file.version !== 2 && file.version !== 3 && file.version !== 4 && file.version !== 5 && file.version !== 6 && file.version !== 7) return { ok: false, error: 'version' }

  const setup = file.setup
  if (!isObject(setup) || !isCents(setup.income) || !isValidISODate(setup.startDate)) return { ok: false, error: 'setup' }

  const through = setup.incomeAddedThrough
  if (through !== undefined && !(typeof through === 'string' && /^\d{4}-\d{2}$/.test(through) && isValidISODate(`${through}-01`))) return { ok: false, error: 'setup' }

  const list = file.transactions
  if (!Array.isArray(list) || list.length > MAX_ITEMS) return { ok: false, error: 'transactions' }
  const transactions: BackupTransaction[] = []
  for (const raw of list) {
    if (
      !isObject(raw) ||
      (raw.type !== 'expense' && raw.type !== 'income') ||
      !isCents(raw.amount) ||
      !isValidISODate(raw.date) ||
      !optionalText(raw.category, 40) ||
      !optionalText(raw.note, 200) ||
      (raw.auto !== undefined && raw.auto !== true)
    ) {
      return { ok: false, error: 'transactions' }
    }
    transactions.push({
      type: raw.type,
      amount: raw.amount,
      date: raw.date,
      ...(raw.category ? { category: raw.category as string } : {}),
      ...(raw.note ? { note: raw.note as string } : {}),
      ...(raw.auto === true ? { auto: true as const } : {}),
    })
  }

  const bills: BackupBill[] = []
  const payments: BackupPayment[] = []
  const goals: BackupGoal[] = []
  const deposits: BackupDeposit[] = []
  const budgets: BackupBudget[] = []
  const closings: BackupClosing[] = []
  if (file.version >= 2) {
    if (!Array.isArray(file.bills) || file.bills.length > MAX_ITEMS) return { ok: false, error: 'bills' }
    for (const raw of file.bills) {
      const bill = parseBill(raw)
      if (!bill || bills.some((b) => b.id === bill.id)) return { ok: false, error: 'bills' }
      bills.push(bill)
    }
    const billIds = new Set(bills.map((b) => b.id))
    if (!Array.isArray(file.payments) || file.payments.length > MAX_ITEMS) return { ok: false, error: 'payments' }
    for (const raw of file.payments) {
      const payment = parsePayment(raw, billIds)
      if (!payment || payments.some((p) => p.id === payment.id)) return { ok: false, error: 'payments' }
      payments.push(payment)
    }
  }
  if (file.version >= 3) {
    if (!Array.isArray(file.goals) || file.goals.length > MAX_ITEMS) return { ok: false, error: 'goals' }
    for (const raw of file.goals) {
      const goal = parseGoal(raw)
      if (!goal || goals.some((g) => g.id === goal.id)) return { ok: false, error: 'goals' }
      goals.push(goal)
    }
    const goalIds = new Set(goals.map((g) => g.id))
    if (!Array.isArray(file.deposits) || file.deposits.length > MAX_ITEMS) return { ok: false, error: 'deposits' }
    for (const raw of file.deposits) {
      const deposit = parseDeposit(raw, goalIds)
      if (!deposit || deposits.some((x) => x.id === deposit.id)) return { ok: false, error: 'deposits' }
      deposits.push(deposit)
    }
  }
  if (file.version >= 4) {
    if (!Array.isArray(file.budgets) || file.budgets.length > MAX_ITEMS) return { ok: false, error: 'budgets' }
    for (const raw of file.budgets) {
      const budget = parseBudget(raw)
      if (!budget || budgets.some((b) => b.id === budget.id || b.category === budget.category)) return { ok: false, error: 'budgets' }
      budgets.push(budget)
    }
  }
  if (file.version >= 5) {
    if (!Array.isArray(file.closings) || file.closings.length > MAX_ITEMS) return { ok: false, error: 'closings' }
    const goalIds = new Set(goals.map((g) => g.id))
    for (const raw of file.closings) {
      const closing = parseClosing(raw, goalIds)
      if (!closing || closings.some((x) => x.month === closing.month)) return { ok: false, error: 'closings' }
      closings.push(closing)
    }
  }

  return {
    ok: true,
    backup: {
      app: 'poupa',
      version: 7,
      exportedAt: typeof file.exportedAt === 'string' ? file.exportedAt : '',
      setup: { income: setup.income, startDate: setup.startDate, ...(typeof through === 'string' ? { incomeAddedThrough: through } : {}) },
      transactions,
      bills,
      payments,
      goals,
      deposits,
      budgets,
      closings,
    },
  }
}
