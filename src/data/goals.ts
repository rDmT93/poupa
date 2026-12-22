import { depositKind, isHandledIn, type DepositKind, type Goal } from '../calc/goals'
import { todayISO } from '../calc/dates'
import { db } from './db'

export async function addGoal(goal: Omit<Goal, 'id'>): Promise<number> {
  return (await db.goals.add(goal)) as number
}

export function updateGoal(id: number, changes: Partial<Omit<Goal, 'id'>>): Promise<number> {
  return db.goals.update(id, changes)
}

/** Deletes a goal and the deposits registered for it. */
export async function deleteGoal(id: number): Promise<void> {
  await db.transaction('rw', db.goals, db.deposits, async () => {
    await db.deposits.where('goalId').equals(id).delete()
    await db.goals.delete(id)
  })
}

/** What putting `amount` into a goal changes in it. */
const grown = (goal: Goal, amount: number) => ({
  saved: Math.max(0, goal.saved + amount),
  invested: goal.type === 'investment' ? Math.max(0, goal.invested + amount) : 0,
})

async function addEntry(goalId: number, month: string, kind: DepositKind, amount: number): Promise<void> {
  await db.transaction('rw', db.goals, db.deposits, async () => {
    const goal = await db.goals.get(goalId)
    if (!goal) return
    if (kind !== 'extra') {
      // one regular deposit or ignored month per goal and month
      const existing = await db.deposits.where('goalId').equals(goalId).toArray()
      if (isHandledIn(existing, goalId, month)) return
    }
    await db.deposits.add({ goalId, month, amount, kind, date: todayISO() })
    if (amount > 0) await db.goals.update(goalId, grown(goal, amount))
  })
}

/** "Já guardei": this month's regular deposit is made and the goal grows by it. Doing it twice in a month does nothing. */
export async function makeDeposit(goalId: number, month: string): Promise<void> {
  const goal = await db.goals.get(goalId)
  if (goal) await addEntry(goalId, month, 'monthly', goal.monthly)
}

/** "Ignorar este mês": the regular deposit is not made and stops coming out of the month's money. */
export const skipMonth = (goalId: number, month: string) => addEntry(goalId, month, 'skip', 0)

/** An ad hoc deposit, any amount, any number of times a month. */
export const addExtraDeposit = (goalId: number, month: string, amount: number) => addEntry(goalId, month, 'extra', amount)

/** "Anular": removes one record (a regular deposit, an ignored month or an ad hoc deposit) and takes back what it added. */
export async function undoEntry(depositId: number): Promise<void> {
  await db.transaction('rw', db.goals, db.deposits, async () => {
    const deposit = await db.deposits.get(depositId)
    if (!deposit) return
    const goal = await db.goals.get(deposit.goalId)
    await db.deposits.delete(depositId)
    if (goal && depositKind(deposit) !== 'skip' && deposit.amount > 0) await db.goals.update(goal.id!, grown(goal, -deposit.amount))
  })
}
