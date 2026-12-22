/** Dates are "YYYY-MM-DD" strings in local time, to avoid UTC surprises. */

export function toISO(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

let shiftDays = 0

/** Moves "today" forward by this many days (the time simulation); 0 is the real day. */
export function setTimeShift(days: number): void {
  shiftDays = days
}

export function todayISO(): string {
  const d = new Date()
  d.setDate(d.getDate() + shiftDays)
  return toISO(d)
}

/** Days left in the month, counting the given day itself. */
export function daysLeftInMonth(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()
  return daysInMonth - day + 1
}

/** "YYYY-MM" of a date. */
export function monthOf(iso: string): string {
  return iso.slice(0, 7)
}

function parts(iso: string): [number, number, number] {
  const [y, m, d] = iso.split('-').map(Number)
  return [y, m, d]
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = parts(from)
  const [ty, tm, td] = parts(to)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000)
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = parts(iso)
  return toISO(new Date(y, m - 1, d + n, 12))
}

/** 0 = Sunday … 6 = Saturday */
export function weekdayOf(iso: string): number {
  const [y, m, d] = parts(iso)
  return new Date(y, m - 1, d, 12).getDay()
}

/** 0 = January … 11 = December */
export function monthIndexOf(iso: string): number {
  return parts(iso)[1] - 1
}

export function dayOfMonth(iso: string): number {
  return parts(iso)[2]
}

export function yearOf(iso: string): number {
  return parts(iso)[0]
}

export function daysInMonth(iso: string): number {
  const [y, m] = parts(iso)
  return new Date(y, m, 0).getDate()
}

/** Every day of the month of `iso`, as ISO strings. */
export function daysOfMonth(iso: string): string[] {
  const prefix = iso.slice(0, 8)
  return Array.from({ length: daysInMonth(iso) }, (_, i) => prefix + String(i + 1).padStart(2, '0'))
}

/** True for a real calendar date written as "YYYY-MM-DD". */
export function isValidISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d, 12)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}
