import { describe, expect, it } from 'vitest'
import {
  depositsToReach, doneTotal, filledBirds, goalsReserve, monthIndexPlus, monthlyNeeded, reachOffset, returnsPart, type Deposit, type Goal,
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
