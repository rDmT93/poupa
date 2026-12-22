/** Dates are "YYYY-MM-DD" strings in local time, to avoid UTC surprises. */

export function toISO(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

export function todayISO(): string {
  return toISO(new Date())
}

/** Days left in the month, counting the given day itself. */
export function daysLeftInMonth(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()
  return daysInMonth - day + 1
}
