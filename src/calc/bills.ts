import { daysInMonth, monthIndexOf, monthOf } from './dates'

export type BillKind = 'fixed' | 'variable'
export type BillFrequency = 'monthly' | 'quarterly' | 'yearly'

export interface Bill {
  id?: number
  name: string
  kind: BillKind
  /** cents; the value of a "fixed" bill (0 for a variable one) */
  amount: number
  /** cents; up to three past invoices a variable bill starts its average from */
  invoices: number[]
  frequency: BillFrequency
  /** day of the month it is paid (1–31; short months use their last day) */
  day: number
  /** 0 = January … 11 = December: a month in which it is paid (only matters when not monthly) */
  month: number
}

export interface Payment {
  id?: number
  billId: number
  month: string // YYYY-MM the payment counts for
  amount: number // cents actually paid
  paidOn: string // YYYY-MM-DD
}

export const PERIOD_MONTHS: Record<BillFrequency, number> = { monthly: 1, quarterly: 3, yearly: 12 }

/** A variable bill's forecast is the average of its last 12 values. */
export const HISTORY_LIMIT = 12

const average = (values: number[]) =>
  values.length === 0 ? 0 : Math.round(values.reduce((a, b) => a + b, 0) / values.length)

/** Past values of a variable bill, oldest first: the invoices given at creation, then each payment. */
export function history(bill: Bill, payments: Payment[], beforeMonth?: string): { month: string | null; amount: number }[] {
  const paid = payments
    .filter((p) => p.billId === bill.id && (beforeMonth === undefined || p.month < beforeMonth))
    .sort((a, b) => (a.month < b.month ? -1 : a.month > b.month ? 1 : 0))
    .map((p) => ({ month: p.month, amount: p.amount }))
  return [...bill.invoices.map((amount) => ({ month: null, amount })), ...paid]
}

/**
 * What the bill is expected to cost each time it is paid. Fixed: its value.
 * Variable: the average of the last 12 values, ignoring payments from `beforeMonth` onwards.
 */
export function forecast(bill: Bill, payments: Payment[], beforeMonth?: string): number {
  if (bill.kind === 'fixed') return bill.amount
  return average(history(bill, payments, beforeMonth).slice(-HISTORY_LIMIT).map((h) => h.amount))
}

export function isDueIn(bill: Bill, monthIndex: number): boolean {
  const period = PERIOD_MONTHS[bill.frequency]
  return (((monthIndex - bill.month) % period) + period) % period === 0
}

/** The day of `monthIso`'s month the bill falls on. */
export function dueDate(bill: Bill, monthIso: string): string {
  const day = Math.min(bill.day, daysInMonth(monthIso))
  return `${monthIso.slice(0, 8)}${String(day).padStart(2, '0')}`
}

export const paymentFor = (bill: Bill, payments: Payment[], month: string) =>
  payments.find((p) => p.billId === bill.id && p.month === month)

/**
 * What this bill takes out of the month's money. Not-monthly bills are spread over their
 * months; when one is actually paid, the difference from the forecast lands in that month.
 */
export function monthlyReserve(bill: Bill, payments: Payment[], month: string): number {
  const expected = forecast(bill, payments, month)
  const paid = paymentFor(bill, payments, month)
  return Math.round(expected / PERIOD_MONTHS[bill.frequency]) + (paid ? paid.amount - expected : 0)
}

export function fixedBillsTotal(bills: Bill[], payments: Payment[], month: string): number {
  return bills.reduce((total, b) => total + monthlyReserve(b, payments, month), 0)
}

export interface DueItem {
  bill: Bill
  date: string
  forecast: number
  payment?: Payment
}

/** Bills that fall in the month of `today`, in payment order, with whether each is already paid. */
export function dueItems(bills: Bill[], payments: Payment[], today: string): DueItem[] {
  const month = monthOf(today)
  return bills
    .filter((b) => isDueIn(b, monthIndexOf(today)))
    .map((bill) => ({
      bill,
      date: dueDate(bill, today),
      forecast: forecast(bill, payments, month),
      payment: paymentFor(bill, payments, month),
    }))
    .sort((a, b) => (a.date === b.date ? a.bill.name.localeCompare(b.bill.name) : a.date < b.date ? -1 : 1))
}

/** Per month, what a bill being created would set aside. */
export function formReserve(p: { kind: BillKind; amount: number; invoices: number[]; frequency: BillFrequency }): number {
  const value = p.kind === 'fixed' ? p.amount : average(p.invoices)
  return Math.round(value / PERIOD_MONTHS[p.frequency])
}

/** How paying `paid` instead of `expected` moves the daily allowance from tomorrow on (null on the last day). */
export function paymentEffectPerDay(expected: number, paid: number, daysLeft: number): number | null {
  return daysLeft > 1 ? Math.round((paid - expected) / (daysLeft - 1)) : null
}

/** The next forecast for a variable bill once `paid` joins its history. */
export function nextForecast(bill: Bill, payments: Payment[], month: string, paid: number): number {
  const past = history(bill, payments, month).map((h) => h.amount)
  return average([...past, paid].slice(-HISTORY_LIMIT))
}
