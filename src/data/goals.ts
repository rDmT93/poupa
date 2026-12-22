import { isDoneIn, type Goal } from '../calc/goals'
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

/** "Já guardei": this month's deposit is made and the goal grows by it. Doing it twice in a month does nothing. */
export async function makeDeposit(goalId: number, month: string): Promise<void> {
  await db.transaction('rw', db.goals, db.deposits, async () => {
    const goal = await db.goals.get(goalId)
    if (!goal) return
    const existing = await db.deposits.where('goalId').equals(goalId).toArray()
    if (isDoneIn(existing, goalId, month)) return
    await db.deposits.add({ goalId, month, amount: goal.monthly })
    await db.goals.update(goalId, {
      saved: goal.saved + goal.monthly,
      invested: goal.type === 'investment' ? goal.invested + goal.monthly : 0,
    })
  })
}

/** "Anular": takes back this month's deposit with exactly what it added. */
export async function undoDeposit(goalId: number, month: string): Promise<void> {
  await db.transaction('rw', db.goals, db.deposits, async () => {
    const goal = await db.goals.get(goalId)
    const deposit = (await db.deposits.where('goalId').equals(goalId).toArray()).find((d) => d.month === month)
    if (!goal || !deposit) return
    await db.deposits.delete(deposit.id!)
    await db.goals.update(goalId, {
      saved: Math.max(0, goal.saved - deposit.amount),
      invested: goal.type === 'investment' ? Math.max(0, goal.invested - deposit.amount) : 0,
    })
  })
}
