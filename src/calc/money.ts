/** All amounts are integer cents. */

const formatter = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
})

/** Thousands use a dot, as in the mocks (Intl's pt-PT would use a space). */
export function formatEuros(cents: number): string {
  return formatter
    .formatToParts(cents / 100)
    .map((p) => (p.type === 'group' ? '.' : p.value))
    .join('')
}

/** Converts what the user types ("1450", "1.450,50", "22,5 €") into cents; null if invalid. */
export function parseEuros(text: string): number | null {
  let t = text.replace(/[€\s]/g, '')
  if (t === '') return null
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
  return Math.round(parseFloat(t) * 100)
}

/** "8 €" for whole amounts, "48,50 €" otherwise. */
export function formatEurosShort(cents: number): string {
  if (cents % 100 !== 0) return formatEuros(cents)
  return formatEuros(cents).replace(/,00(?=\D*$)/, '')
}

/** Cents as text to put in an input: "1450,50" (no thousands separator, no symbol). */
export function toInputText(cents: number): string {
  return formatEuros(cents).replace(/[.€\s]|\u00a0/g, '')
}
