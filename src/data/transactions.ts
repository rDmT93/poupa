import { monthOf } from '../calc/dates'
import { db, type Transaction } from './db'

export async function addTransaction(t: Omit<Transaction, 'id'>): Promise<void> {
  await db.transactions.add(t)
}

/** Every transaction dated in the month of `date`. */
export function transactionsOfMonth(date: string): Promise<Transaction[]> {
  return db.transactions.where('date').startsWith(monthOf(date)).toArray()
}
