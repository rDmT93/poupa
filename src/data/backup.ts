import { buildBackup, type Backup, type BackupBill, type BackupBudget, type BackupClosing, type BackupDeposit, type BackupGoal, type BackupPayment } from '../calc/backup'
import { db } from './db'
import { readIncomeAddedThrough } from './monthlyIncome'
import { readSetup } from './settings'

/** Everything stored on the device, ready to be written to a file. */
export async function createBackup(now = new Date()): Promise<Backup> {
  const setup = await readSetup()
  if (!setup) throw new Error('Nothing to back up yet')
  const incomeAddedThrough = (await readIncomeAddedThrough()) ?? undefined
  const [transactions, bills, payments, goals, deposits, budgets, closings] = await Promise.all([
    db.transactions.orderBy('date').toArray(),
    db.bills.toArray(),
    db.payments.toArray(),
    db.goals.toArray(),
    db.deposits.toArray(),
    db.budgets.toArray(),
    db.closings.toArray(),
  ])
  return buildBackup(
    { income: setup.income, startDate: setup.startDate, incomeAddedThrough },
    transactions,
    bills as BackupBill[],
    payments as BackupPayment[],
    goals as BackupGoal[],
    deposits as BackupDeposit[],
    budgets as BackupBudget[],
    closings as BackupClosing[],
    now,
  )
}

export async function markBackupDone(isoDate: string): Promise<void> {
  await db.settings.put({ key: 'lastBackup', value: isoDate })
}

export async function readLastBackup(): Promise<string | null> {
  const row = await db.settings.get('lastBackup')
  return (row?.value as string | undefined) ?? null
}

/** Replaces all data with the backup, in one transaction: either everything changes or nothing does. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', [db.transactions, db.settings, db.bills, db.payments, db.goals, db.deposits, db.budgets, db.closings], async () => {
    await Promise.all([db.transactions.clear(), db.bills.clear(), db.payments.clear(), db.goals.clear(), db.deposits.clear(), db.budgets.clear(), db.closings.clear()])
    await db.transactions.bulkAdd(backup.transactions)
    await db.bills.bulkAdd(backup.bills)
    await db.payments.bulkAdd(backup.payments)
    await db.goals.bulkAdd(backup.goals)
    await db.deposits.bulkAdd(backup.deposits)
    await db.budgets.bulkAdd(backup.budgets)
    await db.closings.bulkAdd(backup.closings)
    await db.settings.bulkPut([
      { key: 'income', value: backup.setup.income },
      { key: 'startDate', value: backup.setup.startDate },
    ])
    // an older file has no marker: the app then adds the monthly income entries the file lacks
    if (backup.setup.incomeAddedThrough) await db.settings.put({ key: 'incomeAddedThrough', value: backup.setup.incomeAddedThrough })
    else await db.settings.delete('incomeAddedThrough')
  })
}

/** Erases everything stored on the device, in one transaction, so the app starts again from Começar. */
export async function resetAllData(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()))
  })
}
