import { monthOf } from './dates'
import { shiftMonth } from './monthEnd'

/** Category of the automatic monthly income entry: "salary" replaces the expected income, so the allowance does not change. */
export const MONTHLY_INCOME_CATEGORY = 'salary'

/**
 * Months that still need their automatic income entry: from the month of `startDate` (or the month after `through`,
 * the last one already handled) up to the month of `today`. Months already handled are never listed again,
 * so an entry the user deleted does not come back.
 */
export function incomeMonthsDue(startDate: string, today: string, through: string | null): string[] {
  const last = monthOf(today)
  const due: string[] = []
  for (let m = through ? shiftMonth(through, 1) : monthOf(startDate); m <= last; m = shiftMonth(m, 1)) {
    if (m >= monthOf(startDate)) due.push(m)
  }
  return due
}

/** The 1st of the month; in the first month, the day the user started (nothing happens before that). */
export function incomeDate(month: string, startDate: string): string {
  return monthOf(startDate) === month ? startDate : `${month}-01`
}
