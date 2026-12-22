import { describe, expect, it } from 'vitest'
import {
  depositsToReach, doneTotal, extrasIn, filledBirds, goalsReserve, isDoneIn, isHandledIn, monthIndexPlus, monthlyNeeded, projectInvestment,
  reachOffset, returnsPart, type Deposit, type Goal,
} from './goals'

const trip: Goal = { id: 1, name: 'Viagem', type: 'saving', target: 60000, saved: 36000, invested: 0, monthly: 6000, rate: 0, bird: 'bee-eater' }
const invest: Goal = { id: 2, name: 'Longo prazo', type: 'investment', target: 1000000, saved: 150000, invested: 146000, monthly: 4000, rate: 5, bird: 'eagle' }

describe('monthlyNeeded', () => {
  it('savings: target ÷ months', () => {
    expect(monthlyNeeded({ target: 60000, start: 0, ratePct: 0, months: 6 })).toBe(10000)
  })

  it('investments: returns shrink what has to be set aside', () => {
    const plain = monthlyNeeded({ target: 1000000, start: 150000, ratePct: 0, months: 120 })
    const grown = monthlyNeeded({ target: 1000000, start: 150000, ratePct: 5, months: 120 })
    expect(plain).toBe(Math.ceil(850000 / 120))
    expect(grown).toBeLessThan(plain)
  })

  it('what is already there can cover everything', () => {
    expect(monthlyNeeded({ target: 100000, start: 200000, ratePct: 5, months: 12 })).toBe(0)
  })

  it('setting that amount aside actually gets there', () => {
    const input = { target: 1000000, start: 150000, ratePct: 5, months: 120 }
    const m = monthlyNeeded(input)
    expect(depositsToReach({ saved: 150000, target: 1000000, monthly: m, rate: 5 })).toBeLessThanOrEqual(120)
    expect(returnsPart(input, m)).toBeGreaterThan(0)
  })
})

describe('when a goal is reached', () => {
  it('mock: 360 of 600 at 60 € a month needs 4 deposits', () => {
    expect(depositsToReach(trip)).toBe(4)
  })

  it('this month counts, unless it is already done', () => {
    expect(reachOffset(trip, false)).toBe(3)
    expect(reachOffset(trip, true)).toBe(4)
  })

  it('already reached, and too slow', () => {
    expect(reachOffset({ ...trip, saved: 60000 }, false)).toBe('reached')
    expect(reachOffset({ ...trip, monthly: 0 }, false)).toBeNull()
  })

  it('month arithmetic crosses the year', () => {
    expect(monthIndexPlus('2026-12-22', 0)).toEqual({ monthIndex: 11, year: 2026 })
    expect(monthIndexPlus('2026-12-22', 3)).toEqual({ monthIndex: 2, year: 2027 })
  })
})

describe('reserve and progress', () => {
  const deposits: Deposit[] = [{ id: 1, goalId: 1, month: '2026-12', amount: 6000 }]

  it('every goal reserves its monthly amount; reached ones only once deposited', () => {
    expect(goalsReserve([trip, invest], [], '2026-12')).toBe(10000)
    expect(goalsReserve([{ ...trip, saved: 60000 }, invest], [], '2026-12')).toBe(4000)
    expect(goalsReserve([{ ...trip, saved: 60000 }, invest], deposits, '2026-12')).toBe(10000)
  })

  it('totals what was saved this month', () => {
    expect(doneTotal([trip, invest], deposits, '2026-12')).toBe(6000)
    expect(doneTotal([trip, invest], deposits, '2027-01')).toBe(0)
  })

  it('birds in colour are 10% each', () => {
    expect(filledBirds(36000, 60000)).toBe(6)
    expect(filledBirds(150000, 1000000)).toBe(1)
    expect(filledBirds(900000, 600000)).toBe(10)
  })
})

describe('ignoring a month and ad hoc deposits', () => {
  const skip: Deposit = { id: 1, goalId: 1, month: '2026-12', amount: 0, kind: 'skip' }
  const extra: Deposit = { id: 2, goalId: 1, month: '2026-12', amount: 2500, kind: 'extra' }

  it('an ignored month reserves nothing; the other goals are untouched', () => {
    expect(goalsReserve([trip, invest], [skip], '2026-12')).toBe(4000)
    expect(goalsReserve([trip, invest], [skip], '2027-01')).toBe(10000)
  })

  it('ad hoc deposits come out of the month on top of the regular one', () => {
    expect(goalsReserve([trip], [extra], '2026-12')).toBe(6000 + 2500)
    expect(goalsReserve([trip], [skip, extra], '2026-12')).toBe(2500)
  })

  it('records without a kind are regular deposits', () => {
    const old: Deposit = { id: 3, goalId: 1, month: '2026-12', amount: 6000 }
    expect(isDoneIn([old], 1, '2026-12')).toBe(true)
    expect(isHandledIn([skip], 1, '2026-12')).toBe(true)
    expect(isDoneIn([skip, extra], 1, '2026-12')).toBe(false)
    expect(extrasIn([skip, extra, old], 1, '2026-12')).toEqual([extra])
  })

  it('what was put in counts every deposit, not the skip', () => {
    expect(doneTotal([trip], [skip, extra], '2026-12')).toBe(2500)
  })

  it('an investment never counts as reached', () => {
    expect(goalsReserve([{ ...invest, target: 0, saved: 999999 }], [], '2026-12')).toBe(4000)
  })
})

describe('investment projection', () => {
  it('no return: just what is put in', () => {
    const p = projectInvestment({ saved: 10000, monthly: 5000, ratePct: 0, years: 10 })
    expect(p.value).toBe(10000 + 5000 * 120)
    expect(p.returns).toBe(0)
  })

  it('with a return it ends above what was put in', () => {
    const p = projectInvestment({ saved: 0, monthly: 10000, ratePct: 5, years: 10 })
    expect(p.put).toBe(1200000)
    expect(p.value).toBeGreaterThan(p.put)
    expect(p.returns).toBe(p.value - p.put)
  })

  it('zero years is what is there now', () => {
    expect(projectInvestment({ saved: 12345, monthly: 5000, ratePct: 5, years: 0 }).value).toBe(12345)
  })

  it('more years never gives less', () => {
    const at = (years: number) => projectInvestment({ saved: 0, monthly: 5000, ratePct: 4, years }).value
    expect(at(5)).toBeGreaterThan(at(1))
    expect(at(10)).toBeGreaterThan(at(5))
  })
})
