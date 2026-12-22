import type { MonthClosing } from '../calc/monthEnd'
import { db } from './db'

/**
 * Closes a month. If a leftover goes into a goal it is added to what the goal holds
 * (and, for an investment, to what was put in), in the same transaction.
 */
export async function closeMonth(closing: MonthClosing): Promise<void> {
  await db.transaction('rw', db.closings, db.goals, async () => {
    if (await db.closings.get(closing.month)) return
    if (closing.goalId !== undefined) {
      const goal = await db.goals.get(closing.goalId)
      if (!goal) return
      await db.goals.update(goal.id!, {
        saved: goal.saved + closing.delta,
        invested: goal.type === 'investment' ? goal.invested + closing.delta : 0,
      })
    }
    await db.closings.add(closing)
  })
}
