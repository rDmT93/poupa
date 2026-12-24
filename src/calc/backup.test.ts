import { describe, expect, it } from 'vitest'
import { backupFileName, buildBackup, parseBackup } from './backup'

const setup = { income: 145000, startDate: '2026-12-22' }
const bills = [{ id: 1, name: 'Renda', kind: 'fixed' as const, amount: 42000, invoices: [], frequency: 'monthly' as const, day: 1, month: 0 }]
const payments = [{ id: 1, billId: 1, month: '2026-12', amount: 42000, paidOn: '2026-12-01' }]
const goals = [{ id: 1, name: 'Viagem', type: 'saving' as const, target: 60000, saved: 36000, invested: 0, monthly: 6000, rate: 0, bird: 'bee-eater' as const }]
const deposits = [{ id: 1, goalId: 1, month: '2026-12', amount: 6000 }]
const budgets = [{ id: 1, category: 'restaurants', name: 'Restaurantes', limit: 12000 }, { id: 2, category: 'custom-abc', name: 'Animais', limit: 3000 }]
const closings = [{ month: '2026-11', delta: 7540, carry: 0, goalId: 1 }, { month: '2026-10', delta: -3100, carry: -3100 }]
const transactions = [
  { type: 'expense' as const, amount: 1500, date: '2026-12-22', category: 'restaurants', note: 'Jantar' },
  { type: 'income' as const, amount: 5000, date: '2026-12-20' },
]

describe('backup round trip', () => {
  it('what is exported can be imported unchanged', () => {
    const text = JSON.stringify(buildBackup(setup, transactions, bills, payments, goals, deposits, budgets, closings, new Date('2026-12-22T10:00:00Z')))
    const result = parseBackup(text)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.backup.setup).toEqual(setup)
      expect(result.backup.transactions).toEqual(transactions)
      expect(result.backup.bills).toEqual(bills)
      expect(result.backup.payments).toEqual(payments)
      expect(result.backup.goals).toEqual(goals)
      expect(result.backup.deposits).toEqual(deposits)
      expect(result.backup.budgets).toEqual(budgets)
      expect(result.backup.closings).toEqual(closings)
    }
  })

  it('keeps the automatic monthly income entries and the last month handled', () => {
    const auto = [{ type: 'income' as const, amount: 145000, date: '2026-12-22', category: 'salary', note: 'Rendimento do mês', auto: true as const }]
    const text = JSON.stringify(buildBackup({ ...setup, incomeAddedThrough: '2026-12' }, auto, bills, payments, goals, deposits, budgets, closings, new Date('2026-12-22T10:00:00Z')))
    const result = parseBackup(text)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.backup.setup).toEqual({ ...setup, incomeAddedThrough: '2026-12' })
      expect(result.backup.transactions).toEqual(auto)
    }
  })

  it('rejects a bad marker or a bad auto flag', () => {
    const base = JSON.parse(JSON.stringify(buildBackup(setup, transactions, bills, payments, goals, deposits, budgets, closings, new Date())))
    expect(parseBackup(JSON.stringify({ ...base, setup: { ...setup, incomeAddedThrough: '2026-13' } })).ok).toBe(false)
    expect(parseBackup(JSON.stringify({ ...base, setup: { ...setup, incomeAddedThrough: 5 } })).ok).toBe(false)
    expect(parseBackup(JSON.stringify({ ...base, transactions: [{ ...transactions[0], auto: 'yes' }] })).ok).toBe(false)
  })

  it('names the file after the day', () => {
    expect(backupFileName('2026-12-22')).toBe('poupa-copia-2026-12-22.json')
  })
})

describe('parseBackup rejects bad files', () => {
  const good = () => JSON.parse(JSON.stringify(buildBackup(setup, transactions, bills, payments, goals, deposits, budgets, closings, new Date())))
  const errorOf = (data: unknown) => {
    const r = parseBackup(typeof data === 'string' ? data : JSON.stringify(data))
    return r.ok ? null : r.error
  }

  it('not JSON, not an object, wrong app, wrong version', () => {
    expect(errorOf('hello')).toBe('not-json')
    expect(errorOf('[1,2]')).toBe('not-poupa')
    expect(errorOf('null')).toBe('not-poupa')
    expect(errorOf({ ...good(), app: 'other' })).toBe('not-poupa')
    expect(errorOf({ ...good(), version: 8 })).toBe('version')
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

  it('goals: debt flag is kept for savings only', () => {
    const debt = { ...goals[0], bird: 'cuckoo', debt: true }
    const parsed = parseBackup(JSON.stringify({ ...good(), goals: [debt] }))
    expect(parsed.ok && parsed.backup.goals[0].debt).toBe(true)
    expect(errorOf({ ...good(), goals: [{ ...debt, debt: false }] })).toBe('goals')
    expect(errorOf({ ...good(), goals: [{ ...debt, type: 'investment', target: 0 }] })).toBe('goals')
  })

  it('bad goals and deposits', () => {
    const withGoal = (g: unknown) => ({ ...good(), goals: [g] })
    const goal = goals[0]
    expect(errorOf(withGoal({ ...goal, type: 'weird' }))).toBe('goals')
    expect(errorOf(withGoal({ ...goal, target: 0 }))).toBe('goals')
    expect(errorOf(withGoal({ ...goal, bird: 'magpie' }))).toBe('goals')
    expect(errorOf(withGoal({ ...goal, rate: 101 }))).toBe('goals')
    expect(errorOf({ ...good(), goals: [goal, goal] })).toBe('goals')
    expect(errorOf({ ...good(), deposits: [{ ...deposits[0], goalId: 9 }] })).toBe('deposits')
    expect(errorOf({ ...good(), deposits: [{ ...deposits[0], month: '2026-13' }] })).toBe('deposits')
  })

  it('bad budgets', () => {
    const withBudget = (b: unknown) => ({ ...good(), budgets: [b] })
    const budget = budgets[0]
    expect(errorOf(withBudget({ ...budget, category: 'salary' }))).toBe('budgets')
    expect(errorOf(withBudget({ ...budget, limit: 0 }))).toBe('budgets')
    expect(errorOf(withBudget({ ...budget, name: '' }))).toBe('budgets')
    expect(errorOf({ ...good(), budgets: [budget, { ...budget, id: 9 }] })).toBe('budgets')
  })

  it('bad month closings', () => {
    const closing = closings[1]
    expect(errorOf({ ...good(), closings: [{ ...closing, month: '2026-13' }] })).toBe('closings')
    expect(errorOf({ ...good(), closings: [{ ...closing, carry: 1.5 }] })).toBe('closings')
    expect(errorOf({ ...good(), closings: [{ ...closing, goalId: 9 }] })).toBe('closings')
    expect(errorOf({ ...good(), closings: [closing, closing] })).toBe('closings')
  })

  it('goals: an investment has no target, a saving goal needs one; deposit kinds', () => {
    const investment = { id: 2, name: 'Longo prazo', type: 'investment' as const, target: 0, saved: 5000, invested: 5000, monthly: 4000, rate: 5, bird: 'eagle' as const }
    const withInvestment = { ...good(), goals: [goals[0], investment] }
    expect(errorOf(withInvestment)).toBeNull()
    expect(errorOf({ ...good(), goals: [{ ...investment, type: 'saving' }] })).toBe('goals')
    const kinds = [
      { id: 1, goalId: 1, month: '2026-12', amount: 0, kind: 'skip' },
      { id: 2, goalId: 1, month: '2026-12', amount: 2500, kind: 'extra' },
    ]
    expect(errorOf({ ...good(), deposits: kinds })).toBeNull()
    expect(errorOf({ ...good(), deposits: [{ ...kinds[0], amount: 100 }] })).toBe('deposits')
    expect(errorOf({ ...good(), deposits: [{ ...kinds[1], amount: 0 }] })).toBe('deposits')
    expect(errorOf({ ...good(), deposits: [{ ...kinds[1], kind: 'other' }] })).toBe('deposits')
    expect(errorOf({ ...good(), deposits: [{ ...kinds[1], date: '2026-12-22' }] })).toBeNull()
    expect(errorOf({ ...good(), deposits: [{ ...kinds[1], date: '2026-13-40' }] })).toBe('deposits')
    const r = parseBackup(JSON.stringify({ ...good(), deposits: kinds }))
    expect(r.ok && r.backup.deposits.map((d) => d.kind)).toEqual(['skip', 'extra'])
  })

  it('still accepts version 5 files, whose deposits have no kind', () => {
    const v5 = { app: 'poupa', version: 5, setup, transactions, bills, payments, goals, deposits, budgets, closings }
    const r = parseBackup(JSON.stringify(v5))
    expect(r.ok && r.backup.deposits[0].kind === undefined && r.backup.closings.length === 2).toBe(true)
  })

  it('still accepts version 4 files, without month closings', () => {
    const v4 = { app: 'poupa', version: 4, setup, transactions, bills, payments, goals, deposits, budgets }
    const r = parseBackup(JSON.stringify(v4))
    expect(r.ok && r.backup.closings.length === 0 && r.backup.budgets.length === 2).toBe(true)
  })

  it('still accepts version 3 files, without budgets', () => {
    const v3 = { app: 'poupa', version: 3, setup, transactions, bills, payments, goals, deposits }
    const r = parseBackup(JSON.stringify(v3))
    expect(r.ok && r.backup.budgets.length === 0 && r.backup.goals.length === 1).toBe(true)
  })

  it('still accepts version 2 files, without goals', () => {
    const v2 = { app: 'poupa', version: 2, setup, transactions, bills, payments }
    const r = parseBackup(JSON.stringify(v2))
    expect(r.ok && r.backup.goals.length === 0 && r.backup.deposits.length === 0 && r.backup.bills.length === 1).toBe(true)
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
