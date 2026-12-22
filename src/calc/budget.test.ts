import { describe, expect, it } from 'vitest'
import { birdFor, calendarDays, monthMoneyFor, previewRegistration, sparrowLimit, todaySummary, type Entry } from './budget'

const base = { income: 145000, fixedBills: 59000, goals: 16000 } // 700 € for the month
const today = '2026-12-22' // 10 days left
const history: Entry[] = [
  { type: 'expense', amount: 48000, date: '2026-12-10' },
  { type: 'expense', amount: 660, date: today },
]

describe('monthMoneyFor', () => {
  it('uses the expected income when nothing was registered', () => {
    expect(monthMoneyFor(base, [])).toBe(70000)
  })

  it('a salary replaces the expected income; other income is extra', () => {
    const entries: Entry[] = [
      { type: 'income', amount: 150000, date: '2026-12-01', category: 'salary' },
      { type: 'income', amount: 5000, date: '2026-12-05', category: 'gift' },
    ]
    expect(monthMoneyFor(base, entries)).toBe(150000 + 5000 - 59000 - 16000)
  })
})

describe('previewRegistration', () => {
  it('expense today: what is left today and the allowance from tomorrow', () => {
    const r = previewRegistration({ type: 'expense', amount: 1000, date: today, today, base, entries: history })
    expect(r).toMatchObject({ kind: 'expense', when: 'today', leftToday: 540, dayTotal: 1660, tomorrow: 2260, bird: 'kingfisher' })
  })

  it('goes above the allowance → magpie and negative leftover', () => {
    const r = previewRegistration({ type: 'expense', amount: 3000, date: today, today, base, entries: history })
    expect(r).toMatchObject({ kind: 'expense', leftToday: -1460, bird: 'magpie' })
  })

  it('earlier day this month: reduces today\'s allowance', () => {
    const r = previewRegistration({ type: 'expense', amount: 1000, date: '2026-12-20', today, base, entries: history })
    expect(r).toMatchObject({ kind: 'expense', when: 'earlier', leftToday: 1440, dayTotal: 1000, bird: 'kingfisher' }) // 10 € is over a quarter of that day's allowance
  })

  it('previous month does not touch this month', () => {
    const r = previewRegistration({ type: 'expense', amount: 1000, date: '2026-11-30', today, base, entries: history })
    expect(r).toMatchObject({ kind: 'previous-month', month: 10 })
  })

  it('income raises the allowance from tomorrow', () => {
    const r = previewRegistration({ type: 'income', amount: 9000, category: 'gift', date: today, today, base, entries: history })
    expect(r).toMatchObject({ kind: 'income', month: 11, tomorrow: Math.round((70000 + 9000 - 48000 - 660) / 9), bird: 'hen' })
  })

  it('last day of the month has no "tomorrow"', () => {
    const r = previewRegistration({ type: 'expense', amount: 100, date: '2026-12-31', today: '2026-12-31', base, entries: [] })
    expect(r).toMatchObject({ kind: 'expense', tomorrow: null })
  })
})

describe('sparrow limit', () => {
  it('is a quarter of the day\'s allowance, never negative', () => {
    expect(sparrowLimit(2200)).toBe(550)
    expect(sparrowLimit(0)).toBe(0)
    expect(sparrowLimit(-500)).toBe(0)
  })
  it('moves with the allowance: the same spending is small on a big allowance and not on a small one', () => {
    const bird = (allowance: number) => birdFor({ type: 'expense', amount: 1500, dayTotal: 1500, allowance })
    expect(bird(8000)).toBe('sparrow')
    expect(bird(4000)).toBe('kingfisher')
  })
})

describe('birdFor', () => {
  it.each([
    ['expense', 0, 0, 'hoopoe'],
    ['expense', 500, 500, 'sparrow'],
    ['expense', 800, 800, 'kingfisher'],
    ['expense', 2000, 2000, 'kingfisher'],
    ['expense', 2300, 2300, 'magpie'],
    ['income', 5000, 0, 'hen'],
  ] as const)('%s %i → %s', (type, amount, dayTotal, bird) => {
    expect(birdFor({ type, amount, dayTotal, allowance: 2200 })).toBe(bird)
  })
})

describe('todaySummary', () => {
  it('mock example: 15.40 € left today, 213.40 € left for the month', () => {
    const s = todaySummary(base, history, today)
    expect(s).toMatchObject({ allowance: 2200, spentToday: 660, leftToday: 1540, remaining: 21340, daysLeft: 10, bird: 'kingfisher' })
    expect(s.tomorrow).toBe(Math.round(21340 / 9))
  })
})

describe('calendarDays', () => {
  const days = Array.from({ length: 31 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`)
  const calendar = (startDate: string) => calendarDays({ base, entries: history, today, startDate, days })

  it('marks past days with a bird, future days without', () => {
    const c = calendar('2026-12-01')
    expect(c[0]).toMatchObject({ state: 'tracked', bird: 'hoopoe' }) // 1 Dec: nothing spent
    expect(c[9]).toMatchObject({ state: 'tracked', spent: 48000, bird: 'magpie' }) // 10 Dec: 480 €
    expect(c[21]).toMatchObject({ state: 'tracked', spent: 660, bird: 'kingfisher' }) // today
    expect(c[22]).toMatchObject({ state: 'future', bird: null })
  })

  it('days before the app was started are untracked', () => {
    const c = calendar('2026-12-20')
    expect(c[18].state).toBe('untracked')
    expect(c[19].state).toBe('tracked')
  })
})
