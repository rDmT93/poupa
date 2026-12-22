import { afterEach, describe, expect, it } from 'vitest'
import { setTimeShift, todayISO, toISO } from './dates'

describe('time shift (the time simulation)', () => {
  afterEach(() => setTimeShift(0))

  it('is the real day by default', () => {
    expect(todayISO()).toBe(toISO(new Date()))
  })

  it('moves today forward by whole days, across month ends', () => {
    setTimeShift(1)
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    expect(todayISO()).toBe(toISO(tomorrow))
    setTimeShift(40)
    const later = new Date()
    later.setDate(later.getDate() + 40)
    expect(todayISO()).toBe(toISO(later))
  })
})
