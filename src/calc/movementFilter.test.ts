import { describe, expect, it } from 'vitest'
import { activeFilterCount, emptyFilter, matchesFilter, type Searchable } from './movementFilter'

const coffee: Searchable = { date: '2026-12-10', amount: 150, category: 'restaurants', texts: ['Café com leite', 'Restaurantes', 'Despesa'] }
const rent: Searchable = { date: '2026-11-01', amount: 55000, texts: ['Renda', 'Conta fixa'] }

describe('matchesFilter', () => {
  it('matches everything with no filter', () => {
    expect(matchesFilter(coffee, emptyFilter)).toBe(true)
    expect(matchesFilter(rent, emptyFilter)).toBe(true)
  })

  it('searches ignoring case and accents, all words must be found', () => {
    expect(matchesFilter(coffee, { ...emptyFilter, text: 'CAFE' })).toBe(true)
    expect(matchesFilter(coffee, { ...emptyFilter, text: 'leite restaurantes' })).toBe(true)
    expect(matchesFilter(coffee, { ...emptyFilter, text: 'cafe pizza' })).toBe(false)
  })

  it('filters by category: only transactions of that category', () => {
    expect(matchesFilter(coffee, { ...emptyFilter, category: 'restaurants' })).toBe(true)
    expect(matchesFilter(coffee, { ...emptyFilter, category: 'home' })).toBe(false)
    expect(matchesFilter(rent, { ...emptyFilter, category: 'home' })).toBe(false)
  })

  it('filters by period, ends included', () => {
    expect(matchesFilter(coffee, { ...emptyFilter, from: '2026-12-10', to: '2026-12-10' })).toBe(true)
    expect(matchesFilter(coffee, { ...emptyFilter, from: '2026-12-11' })).toBe(false)
    expect(matchesFilter(rent, { ...emptyFilter, to: '2026-10-31' })).toBe(false)
  })

  it('filters by amount, ends included', () => {
    expect(matchesFilter(coffee, { ...emptyFilter, min: 150, max: 150 })).toBe(true)
    expect(matchesFilter(coffee, { ...emptyFilter, min: 151 })).toBe(false)
    expect(matchesFilter(rent, { ...emptyFilter, max: 1000 })).toBe(false)
  })
})

describe('activeFilterCount', () => {
  it('counts the parts that are set', () => {
    expect(activeFilterCount(emptyFilter)).toBe(0)
    expect(activeFilterCount({ ...emptyFilter, text: '  ', min: 0 })).toBe(1)
    expect(activeFilterCount({ ...emptyFilter, text: 'a', category: 'home', from: '2026-01-01' })).toBe(3)
  })
})
