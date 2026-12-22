import { describe, expect, it } from 'vitest'
import { backupFileName, buildBackup, parseBackup } from './backup'

const setup = { income: 145000, startDate: '2026-12-22' }
const bills = [{ id: 1, name: 'Renda', kind: 'fixed' as const, amount: 42000, invoices: [], frequency: 'monthly' as const, day: 1, month: 0 }]
const payments = [{ id: 1, billId: 1, month: '2026-12', amount: 42000, paidOn: '2026-12-01' }]
const transactions = [
  { type: 'expense' as const, amount: 1500, date: '2026-12-22', category: 'restaurants', note: 'Jantar' },
  { type: 'income' as const, amount: 5000, date: '2026-12-20' },
]

describe('backup round trip', () => {
  it('what is exported can be imported unchanged', () => {
    const text = JSON.stringify(buildBackup(setup, transactions, bills, payments, new Date('2026-12-22T10:00:00Z')))
    const result = parseBackup(text)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.backup.setup).toEqual(setup)
      expect(result.backup.transactions).toEqual(transactions)
      expect(result.backup.bills).toEqual(bills)
      expect(result.backup.payments).toEqual(payments)
    }
  })

  it('names the file after the day', () => {
    expect(backupFileName('2026-12-22')).toBe('poupa-copia-2026-12-22.json')
  })
})

describe('parseBackup rejects bad files', () => {
  const good = () => JSON.parse(JSON.stringify(buildBackup(setup, transactions, bills, payments, new Date())))
  const errorOf = (data: unknown) => {
    const r = parseBackup(typeof data === 'string' ? data : JSON.stringify(data))
    return r.ok ? null : r.error
  }

  it('not JSON, not an object, wrong app, wrong version', () => {
    expect(errorOf('hello')).toBe('not-json')
    expect(errorOf('[1,2]')).toBe('not-poupa')
    expect(errorOf('null')).toBe('not-poupa')
    expect(errorOf({ ...good(), app: 'other' })).toBe('not-poupa')
    expect(errorOf({ ...good(), version: 3 })).toBe('version')
  })

  it('bad setup', () => {
    expect(errorOf({ ...good(), setup: { income: -5, startDate: '2026-12-22' } })).toBe('setup')
    expect(errorOf({ ...good(), setup: { income: 1000.5, startDate: '2026-12-22' } })).toBe('setup')
    expect(errorOf({ ...good(), setup: { income: 1000, startDate: '2026-02-30' } })).toBe('setup')
    expect(errorOf({ ...good(), setup: undefined })).toBe('setup')
  })

  it('bad transactions', () => {
    const withTx = (t: unknown) => ({ ...good(), transactions: [t] })
    expect(errorOf(withTx({ type: 'gift', amount: 100, date: '2026-12-22' }))).toBe('transactions')
    expect(errorOf(withTx({ type: 'expense', amount: 0, date: '2026-12-22' }))).toBe('transactions')
    expect(errorOf(withTx({ type: 'expense', amount: 1.5, date: '2026-12-22' }))).toBe('transactions')
    expect(errorOf(withTx({ type: 'expense', amount: 100, date: '22/12/2026' }))).toBe('transactions')
    expect(errorOf(withTx({ type: 'expense', amount: 100, date: '2026-12-22', note: 42 }))).toBe('transactions')
    expect(errorOf(withTx(null))).toBe('transactions')
    expect(errorOf({ ...good(), transactions: 'nope' })).toBe('transactions')
  })

  it('bad bills and payments', () => {
    const withBill = (b: unknown) => ({ ...good(), bills: [b] })
    const bill = bills[0]
    expect(errorOf(withBill({ ...bill, kind: 'weird' }))).toBe('bills')
    expect(errorOf(withBill({ ...bill, amount: 0 }))).toBe('bills')
    expect(errorOf(withBill({ ...bill, day: 32 }))).toBe('bills')
    expect(errorOf(withBill({ ...bill, month: 12 }))).toBe('bills')
    expect(errorOf(withBill({ ...bill, name: '' }))).toBe('bills')
    expect(errorOf({ ...good(), bills: [bill, bill] })).toBe('bills')
    expect(errorOf({ ...good(), payments: [{ ...payments[0], billId: 99 }] })).toBe('payments')
    expect(errorOf({ ...good(), payments: [{ ...payments[0], month: '2026-13' }] })).toBe('payments')
    expect(errorOf({ ...good(), payments: [{ ...payments[0], amount: 0 }] })).toBe('payments')
  })

  it('still accepts version 1 files, without bills', () => {
    const v1 = { app: 'poupa', version: 1, setup, transactions }
    const r = parseBackup(JSON.stringify(v1))
    expect(r.ok && r.backup.bills.length === 0 && r.backup.payments.length === 0).toBe(true)
  })

  it('drops unknown fields', () => {
    const data = good()
    data.transactions[0].evil = '<script>'
    const r = parseBackup(JSON.stringify(data))
    expect(r.ok && 'evil' in r.backup.transactions[0]).toBe(false)
  })
})
