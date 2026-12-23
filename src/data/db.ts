import Dexie, { type EntityTable } from 'dexie'
import type { Bill, Payment } from '../calc/bills'
import type { Budget } from '../calc/budgets'
import type { Deposit, Goal } from '../calc/goals'
import type { MonthClosing } from '../calc/monthEnd'

export interface Transaction {
  id?: number
  type: 'expense' | 'income'
  amount: number // cents, always positive
  date: string // YYYY-MM-DD
  category?: string
  note?: string
  /** added by the app (the monthly income), not typed by the user */
  auto?: true
}

export interface Setting {
  key: string
  value: unknown
}

class PoupaDB extends Dexie {
  transactions!: EntityTable<Transaction, 'id'>
  settings!: EntityTable<Setting, 'key'>
  bills!: EntityTable<Bill, 'id'>
  payments!: EntityTable<Payment, 'id'>
  goals!: EntityTable<Goal, 'id'>
  deposits!: EntityTable<Deposit, 'id'>
  budgets!: EntityTable<Budget, 'id'>
  closings!: EntityTable<MonthClosing, 'month'>

  constructor() {
    super('poupa')
    this.version(1).stores({
      transactions: '++id, date, type',
      settings: 'key',
    })
    this.version(2).stores({
      bills: '++id',
      payments: '++id, billId, month',
    })
    this.version(3).stores({
      goals: '++id',
      deposits: '++id, goalId, month',
    })
    this.version(4).stores({
      budgets: '++id, category',
    })
    this.version(5).stores({
      closings: 'month',
    })
  }
}

export const db = new PoupaDB()
