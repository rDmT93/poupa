/** Search and filters of the movements list. Empty text / category / dates and null amounts mean "no filter". */
export interface MovementFilter {
  text: string
  /** a category id; when set, only transactions of that category match (bill payments and deposits have none) */
  category: string
  from: string // YYYY-MM-DD
  to: string // YYYY-MM-DD
  /** cents, inclusive */
  min: number | null
  max: number | null
}

export const emptyFilter: MovementFilter = { text: '', category: '', from: '', to: '', min: null, max: null }

/** Lower case, no accents, so "cafe" finds "Café". */
export const normalize = (text: string): string =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** How many parts of the filter are set (the search text counts as one). */
export function activeFilterCount(f: MovementFilter): number {
  return [f.text.trim() !== '', f.category !== '', f.from !== '', f.to !== '', f.min !== null, f.max !== null].filter(Boolean).length
}

export interface Searchable {
  date: string
  amount: number
  /** category id, for transactions */
  category?: string
  /** every piece of text the search looks at (name, note, category label, type…) */
  texts: string[]
}

export function matchesFilter(item: Searchable, f: MovementFilter): boolean {
  const words = normalize(f.text).split(/\s+/).filter(Boolean)
  if (words.length > 0) {
    const haystack = normalize(item.texts.join(' '))
    if (!words.every((w) => haystack.includes(w))) return false
  }
  if (f.category !== '' && item.category !== f.category) return false
  if (f.from !== '' && item.date < f.from) return false
  if (f.to !== '' && item.date > f.to) return false
  if (f.min !== null && item.amount < f.min) return false
  if (f.max !== null && item.amount > f.max) return false
  return true
}
