import type { Bill, Payment } from './bills'
import { isValidISODate } from './dates'

/** The backup file: everything the app stores, as plain JSON. */
export interface BackupTransaction {
  type: 'expense' | 'income'
  amount: number // cents
  date: string // YYYY-MM-DD
  category?: string
  note?: string
}

export type BackupBill = Required<Pick<Bill, 'id'>> & Omit<Bill, 'id'>
export type BackupPayment = Omit<Payment, 'id'> & { id: number }

export interface Backup {
  app: 'poupa'
  version: 2
  exportedAt: string // ISO timestamp
  setup: { income: number; startDate: string }
  transactions: BackupTransaction[]
  bills: BackupBill[]
  payments: BackupPayment[]
}

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024
const MAX_ITEMS = 100_000

export function buildBackup(
  setup: Backup['setup'],
  transactions: BackupTransaction[],
  bills: BackupBill[],
  payments: BackupPayment[],
  now: Date,
): Backup {
  return {
    app: 'poupa',
    version: 2,
    exportedAt: now.toISOString(),
    setup: { income: setup.income, startDate: setup.startDate },
    transactions: transactions.map((t) => ({
      type: t.type,
      amount: t.amount,
      date: t.date,
      ...(t.category ? { category: t.category } : {}),
      ...(t.note ? { note: t.note } : {}),
    })),
    bills: bills.map((b) => ({
      id: b.id, name: b.name, kind: b.kind, amount: b.amount, invoices: b.invoices,
      frequency: b.frequency, day: b.day, month: b.month,
    })),
    payments: payments.map((p) => ({ id: p.id, billId: p.billId, month: p.month, amount: p.amount, paidOn: p.paidOn })),
  }
}

export function backupFileName(isoDate: string): string {
  return `poupa-copia-${isoDate}.json`
}

export type BackupError = 'too-large' | 'not-json' | 'not-poupa' | 'version' | 'setup' | 'transactions' | 'bills' | 'payments'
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

/**
 * Reads a backup file's text and checks everything before the app touches its own data.
 * Only known fields are kept, so a hand-edited file cannot smuggle anything else in.
 * Version 1 files (made before fixed bills existed) are still accepted.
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
  if (file.version !== 1 && file.version !== 2) return { ok: false, error: 'version' }

  const setup = file.setup
  if (!isObject(setup) || !isCents(setup.income) || !isValidISODate(setup.startDate)) return { ok: false, error: 'setup' }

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
      !optionalText(raw.note, 200)
    ) {
      return { ok: false, error: 'transactions' }
    }
    transactions.push({
      type: raw.type,
      amount: raw.amount,
      date: raw.date,
      ...(raw.category ? { category: raw.category as string } : {}),
      ...(raw.note ? { note: raw.note as string } : {}),
    })
  }

  const bills: BackupBill[] = []
  const payments: BackupPayment[] = []
  if (file.version === 2) {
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

  return {
    ok: true,
    backup: {
      app: 'poupa',
      version: 2,
      exportedAt: typeof file.exportedAt === 'string' ? file.exportedAt : '',
      setup: { income: setup.income, startDate: setup.startDate },
      transactions,
      bills,
      payments,
    },
  }
}
