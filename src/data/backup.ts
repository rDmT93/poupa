import { buildBackup, type Backup } from '../calc/backup'
import { db } from './db'
import { readSetup } from './settings'

/** Everything stored on the device, ready to be written to a file. */
export async function createBackup(now = new Date()): Promise<Backup> {
  const setup = await readSetup()
  if (!setup) throw new Error('Nothing to back up yet')
  const transactions = await db.transactions.orderBy('date').toArray()
  return buildBackup({ income: setup.income, startDate: setup.startDate }, transactions, now)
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
  await db.transaction('rw', db.transactions, db.settings, async () => {
    await db.transactions.clear()
    await db.transactions.bulkAdd(backup.transactions)
    await db.settings.bulkPut([
      { key: 'income', value: backup.setup.income },
      { key: 'startDate', value: backup.setup.startDate },
    ])
  })
}
