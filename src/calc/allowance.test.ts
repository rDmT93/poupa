import { describe, expect, it } from 'vitest'
import { leftToSpendToday, monthlyMoney, todayAllowance } from './allowance'

describe('allowance', () => {
  it('mock example: 1,450 − 590 − 160 = 700 €; 700 ÷ 31 = 22.58 €', () => {
    const month = monthlyMoney({ income: 145000, fixedBills: 59000, goals: 16000 })
    expect(month).toBe(70000)
    expect(todayAllowance(month, 0, 31)).toBe(2258)
  })

  it('22 December: 480 € spent before, 10 days left → 22 €; minus 6.60 € = 15.40 €', () => {
    const allowance = todayAllowance(70000, 48000, 10)
    expect(allowance).toBe(2200)
    expect(leftToSpendToday(allowance, 660)).toBe(1540)
  })
})
