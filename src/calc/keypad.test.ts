import { describe, expect, it } from 'vitest'
import { pressKey, rawToCents } from './keypad'

const type = (keys: string) => [...keys].reduce((raw, k) => pressKey(raw, k === 'd' ? 'del' : k), '0')

describe('pressKey', () => {
  it('builds amounts from "0" without a leading zero', () => {
    expect(type('12')).toBe('12')
    expect(type('0005')).toBe('5')
  })
  it('allows one comma and two decimals', () => {
    expect(type('12,,5')).toBe('12,5')
    expect(type('12,345')).toBe('12,34')
  })
  it('limits to four integer digits', () => {
    expect(type('123456')).toBe('1234')
  })
  it('deletes back to 0', () => {
    expect(type('12d')).toBe('1')
    expect(type('1dd')).toBe('0')
    expect(type('1,d')).toBe('1')
  })
})

describe('rawToCents', () => {
  it.each([['0', 0], ['12,', 1200], ['12,5', 1250], ['6,60', 660]])('%s → %i', (raw, cents) => {
    expect(rawToCents(raw)).toBe(cents)
  })
})
