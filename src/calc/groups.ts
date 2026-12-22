export interface Dated {
  date: string
  amount: number
}

/** Groups transactions (already sorted newest first) by day, keeping that order. */
export function groupByDay<T extends Dated>(items: T[]): { date: string; items: T[]; total: number }[] {
  const groups: { date: string; items: T[]; total: number }[] = []
  for (const item of items) {
    const last = groups[groups.length - 1]
    if (last && last.date === item.date) {
      last.items.push(item)
      last.total += item.amount
    } else {
      groups.push({ date: item.date, items: [item], total: item.amount })
    }
  }
  return groups
}
