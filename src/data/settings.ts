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

/** Whether the hoopoe call plays when the app opens. On unless the user turned it off. */
export async function readStartupSound(): Promise<boolean> {
  return (await db.settings.get('startupSound'))?.value !== false
}

export async function saveStartupSound(on: boolean): Promise<void> {
  await db.settings.put({ key: 'startupSound', value: on })
}

/** Whether the stork sound plays when a fixed bill is created. On unless the user turned it off. */
export async function readBillSound(): Promise<boolean> {
  return (await db.settings.get('billSound'))?.value !== false
}

export async function saveBillSound(on: boolean): Promise<void> {
  await db.settings.put({ key: 'billSound', value: on })
}
