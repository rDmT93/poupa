import type { Bill, Payment } from '../calc/bills'
import { db } from './db'

export async function addBill(bill: Omit<Bill, 'id'>): Promise<number> {
  return (await db.bills.add(bill)) as number
}

export function updateBill(id: number, bill: Omit<Bill, 'id'>): Promise<number> {
  return db.bills.update(id, bill)
}

/** Deletes a bill and the payments registered for it. */
export async function deleteBill(id: number): Promise<void> {
  await db.transaction('rw', db.bills, db.payments, async () => {
    await db.payments.where('billId').equals(id).delete()
    await db.bills.delete(id)
  })
}

/** Registers that a bill was paid for `month`. Paying twice for the same month keeps the first payment. */
export async function payBill(payment: Omit<Payment, 'id'>): Promise<void> {
  await db.transaction('rw', db.payments, async () => {
    const existing = await db.payments.where('billId').equals(payment.billId).filter((p) => p.month === payment.month).first()
    if (!existing) await db.payments.add(payment)
  })
}

export function undoPayment(id: number): Promise<void> {
  return db.payments.delete(id)
}
