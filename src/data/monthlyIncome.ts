import { monthOf } from '../calc/dates'
import { incomeDate, incomeMonthsDue, MONTHLY_INCOME_CATEGORY } from '../calc/monthlyIncome'
import { monthlyIncomeNote } from '../text/pt'
import { db } from './db'
import type { Setup } from './settings'

const THROUGH_KEY = 'incomeAddedThrough'

/** The last month whose income entry was already handled (added, or skipped because the month had a salary). */
export async function readIncomeAddedThrough(): Promise<string | null> {
  return ((await db.settings.get(THROUGH_KEY))?.value as string | undefined) ?? null
}

/**
 * Adds the monthly income ("Quanto recebes por mês") as an income entry in every month up to today that does not have
 * one yet: on the 1st (the start date in the first month). A month that already has a salary entry is left alone,
 * so nothing is counted twice. One transaction, so running it twice at once adds nothing twice.
 */
export async function addMonthlyIncome(setup: Setup, today: string): Promise<void> {
  if (setup.income <= 0) return
  await db.transaction('rw', db.transactions, db.settings, async () => {
    const due = incomeMonthsDue(setup.startDate, today, await readIncomeAddedThrough())
    if (due.length === 0) return
    for (const month of due) {
      const salaries = await db.transactions
        .where('date')
        .startsWith(month)
        .filter((t) => t.type === 'income' && t.category === MONTHLY_INCOME_CATEGORY)
        .count()
      if (salaries === 0) {
        await db.transactions.add({
          type: 'income',
          amount: setup.income,
          date: incomeDate(month, setup.startDate),
          category: MONTHLY_INCOME_CATEGORY,
          note: monthlyIncomeNote,
          auto: true,
        })
      }
    }
    await db.settings.put({ key: THROUGH_KEY, value: due[due.length - 1] })
  })
}

/** When the income changes in Settings, this month's automatic entry follows it (past months keep what they had). */
export async function syncMonthlyIncome(today: string, income: number): Promise<void> {
  if (income <= 0) return
  await db.transactions
    .where('date')
    .startsWith(monthOf(today))
    .filter((t) => t.auto === true)
    .modify({ amount: income })
}
