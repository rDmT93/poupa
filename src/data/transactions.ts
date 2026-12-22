import { monthOf } from '../calc/dates'
import { db, type Transaction } from './db'

export async function addTransaction(t: Omit<Transaction, 'id'>): Promise<void> {
  await db.transactions.add(t)
}

/** Every transaction dated in the month of `date`. */
export function transactionsOfMonth(date: string): Promise<Transaction[]> {
  return db.transactions.where('date').startsWith(monthOf(date)).toArray()
}

export function updateTransaction(id: number, changes: Partial<Omit<Transaction, 'id'>>): Promise<number> {
  return db.transactions.update(id, changes)
}

export function deleteTransaction(id: number): Promise<void> {
  return db.transactions.delete(id)
}

/** Puts a deleted transaction back (same id), for "Anular". */
export async function restoreTransaction(t: Transaction): Promise<void> {
  await db.transactions.put(t)
}

/** Every transaction, newest day first. */
export async function allTransactions(): Promise<Transaction[]> {
  const all = await db.transactions.toArray()
  return all.sort((a, b) => (a.date === b.date ? (b.id ?? 0) - (a.id ?? 0) : a.date < b.date ? 1 : -1))
}
