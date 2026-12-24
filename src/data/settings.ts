import { db } from './db'

/** Expected monthly income in cents, and the day the user started using the app. */
export interface Setup {
  income: number
  startDate: string
}

export async function readSetup(): Promise<Setup | null> {
  const [income, startDate] = await Promise.all([db.settings.get('income'), db.settings.get('startDate')])
  if (!income || !startDate) return null
  return { income: income.value as number, startDate: startDate.value as string }
}

export async function saveSetup(setup: Setup): Promise<void> {
  await db.settings.bulkPut([
    { key: 'income', value: setup.income },
    { key: 'startDate', value: setup.startDate },
  ])
}

/**
 * Whether the app's sounds play (the hoopoe call when it opens, the stork when a fixed bill is created).
 * One switch for all of them; on unless the user turned it off. Older installs saved the hoopoe's own
 * switch under `startupSound`, which still counts until the new one is saved.
 */
export async function readSound(): Promise<boolean> {
  const current = await db.settings.get('sound')
  if (current) return current.value !== false
  return (await db.settings.get('startupSound'))?.value !== false
}

export async function saveSound(on: boolean): Promise<void> {
  await db.settings.put({ key: 'sound', value: on })
}

/** Whether the introduction was already shown (a device preference, not part of the backup). */
export async function readIntroSeen(): Promise<boolean> {
  return (await db.settings.get('introSeen'))?.value === true
}

export async function saveIntroSeen(): Promise<void> {
  await db.settings.put({ key: 'introSeen', value: true })
}
