import { describe, expect, it } from 'vitest'
import { groupByDay } from './groups'

describe('groupByDay', () => {
  it('groups consecutive items of the same day and sums them', () => {
    const groups = groupByDay([
      { date: '2026-12-22', amount: 400 },
      { date: '2026-12-22', amount: 260 },
      { date: '2026-12-21', amount: 1840 },
    ])
    expect(groups.map((g) => [g.date, g.items.length, g.total])).toEqual([
      ['2026-12-22', 2, 660],
      ['2026-12-21', 1, 1840],
    ])
  })

  it('returns nothing for an empty list', () => {
    expect(groupByDay([])).toEqual([])
  })
})
