/**
 * Budget rules. "Allowance" is the app's "folga": how much can be spent per day.
 * All amounts are integer cents to avoid floating-point errors.
 */

export function monthlyMoney(p: {
  income: number
  fixedBills: number
  goals: number
  carriedOver?: number
}): number {
  return p.income - p.fixedBills - p.goals + (p.carriedOver ?? 0)
}

/** Today's allowance = (money for the month − spending on previous days) ÷ days left, counting today. */
export function todayAllowance(monthlyMoney: number, spentOnPreviousDays: number, daysLeft: number): number {
  return Math.round((monthlyMoney - spentOnPreviousDays) / daysLeft)
}

export function leftToSpendToday(allowance: number, spentToday: number): number {
  return allowance - spentToday
}
