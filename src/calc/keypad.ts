import { parseEuros } from './money'

/** The registration keypad builds the amount as text: "0" → "12" → "12,5". */
export function pressKey(raw: string, key: string): string {
  if (key === 'del') return raw.length > 1 ? raw.slice(0, -1) : '0'
  if (key === ',') return raw.includes(',') ? raw : raw + ','
  const [int, dec] = raw.split(',')
  if (dec !== undefined) return dec.length < 2 ? raw + key : raw
  if (int.length >= 4) return raw
  return raw === '0' ? key : raw + key
}

export function rawToCents(raw: string): number {
  const text = raw.endsWith(',') ? raw.slice(0, -1) : raw
  return parseEuros(text) ?? 0
}
