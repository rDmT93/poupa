import { isBuiltIn, newCustomCategory, resolveName, type Budget } from '../calc/budgets'
import { expenseCategories } from './categories'
import { db } from './db'

export type SaveBudgetResult = 'saved' | 'exists'

/** Creates a budget for a typed name: a built-in category if the name matches one, otherwise a new custom one. */
export async function addBudget(name: string, limit: number): Promise<SaveBudgetResult> {
  return db.transaction('rw', db.budgets, async () => {
    const { category, existing } = resolveName(name, await db.budgets.toArray())
    if (existing) return 'exists'
    const builtIn = expenseCategories.find((c) => c.id === category)
    await db.budgets.add({
      category: builtIn ? builtIn.id : newCustomCategory(),
      name: builtIn ? builtIn.label : name.trim(),
      limit,
    })
    return 'saved'
  })
}

/** Built-in categories keep their name; only custom ones can be renamed. */
export async function updateBudget(budget: Budget, changes: { name: string; limit: number }): Promise<void> {
  const rename = isBuiltIn(budget.category) ? {} : { name: changes.name.trim() }
  await db.budgets.update(budget.id!, { ...rename, limit: changes.limit })
}
