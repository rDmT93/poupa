/** Portuguese (Portugal) text and date wording shown to the user. */
import { isHandledIn, monthIndexPlus, reachOffset, type Deposit, type Goal } from '../calc/goals'
import type { BirdId } from '../calc/budget'
import { addDays, daysBetween, dayOfMonth, monthIndexOf, weekdayOf, yearOf } from '../calc/dates'

const weekdaysShort = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const monthsShort = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const monthsLong = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

/** "17 dez" */
export function shortDay(iso: string): string {
  return `${dayOfMonth(iso)} ${monthsShort[monthIndexOf(iso)]}`
}

/** "qua, 17 dez" */
export function weekdayAndDay(iso: string): string {
  return `${weekdaysShort[weekdayOf(iso)]}, ${shortDay(iso)}`
}

/** "Hoje, 22 dez 2026" / "Ontem, 21 dez 2026" / "sáb, 20 dez 2026" */
export function dayOption(iso: string, today: string): string {
  const back = daysBetween(iso, today)
  const lead = back === 0 ? 'Hoje' : back === 1 ? 'Ontem' : weekdaysShort[weekdayOf(iso)]
  return `${lead}, ${shortDay(iso)} ${yearOf(iso)}`
}

/** The last `count` days, today first. */
export function recentDays(today: string, count: number): { iso: string; label: string }[] {
  return Array.from({ length: count }, (_, n) => {
    const iso = addDays(today, -n)
    return { iso, label: dayOption(iso, today) }
  })
}

/** Note of the income entry the app adds every month. */
export const monthlyIncomeNote = 'Rendimento do mês'

export const birdNames: Record<BirdId, string> = {
  hoopoe: 'Poupa',
  sparrow: 'Pardal',
  kingfisher: 'Guarda-rios',
  magpie: 'Pega-rabuda',
  hen: 'Galinha',
}

export const birdMeanings: Record<BirdId, string> = {
  hoopoe: 'ainda sem gasto',
  sparrow: 'gasto pequeno',
  kingfisher: 'dentro da folga',
  magpie: 'acima da folga',
  hen: 'dinheiro a entrar',
}

const weekdaysLong = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/** "Terça, 22 de dezembro" */
export function longDate(iso: string): string {
  return `${weekdaysLong[weekdayOf(iso)]}, ${dayOfMonth(iso)} de ${monthsLong[monthIndexOf(iso)]}`
}

/** "Dezembro" */
export function monthTitle(iso: string): string {
  const name = monthsLong[monthIndexOf(iso)]
  return name[0].toUpperCase() + name.slice(1)
}

/** "ter, 22" */
export function weekdayAndNumber(iso: string): string {
  return `${weekdaysShort[weekdayOf(iso)]}, ${dayOfMonth(iso)}`
}

/** "Hoje" / "Ontem" / "Domingo, 20" (with the month when it is not the current one) */
export function dayGroupLabel(iso: string, today: string): string {
  const back = daysBetween(iso, today)
  if (back === 0) return 'Hoje'
  if (back === 1) return 'Ontem'
  const sameMonth = iso.slice(0, 7) === today.slice(0, 7)
  return `${weekdaysLong[weekdayOf(iso)]}, ${dayOfMonth(iso)}${sameMonth ? '' : ' ' + monthsShort[monthIndexOf(iso)]}`
}

import type { BackupError } from '../calc/backup'

export const backupErrors: Record<BackupError, string> = {
  'too-large': 'O ficheiro é grande demais para ser uma cópia da Poupa.',
  'not-json': 'Este ficheiro não parece uma cópia da Poupa.',
  'not-poupa': 'Este ficheiro não é uma cópia da Poupa.',
  version: 'Esta cópia vem de uma versão que a app ainda não percebe.',
  setup: 'A cópia está danificada (faltam ou estão errados os dados de arranque).',
  transactions: 'A cópia está danificada (há movimentos com dados errados).',
  bills: 'A cópia está danificada (há contas fixas com dados errados).',
  payments: 'A cópia está danificada (há pagamentos com dados errados).',
  goals: 'A cópia está danificada (há objetivos com dados errados).',
  deposits: 'A cópia está danificada (há valores guardados com dados errados).',
  budgets: 'A cópia está danificada (há orçamentos com dados errados).',
  closings: 'A cópia está danificada (há fins de mês com dados errados).',
}

/** "22 dez 2026" */
export function fullDay(iso: string): string {
  return `${shortDay(iso)} ${yearOf(iso)}`
}

/** "segunda", "terça"… (lower case, for use inside a sentence) */
export function weekdayLower(iso: string): string {
  return weekdaysLong[weekdayOf(iso)].toLowerCase()
}

/** "ter" */
export function weekdayShort(iso: string): string {
  return weekdaysShort[weekdayOf(iso)]
}

/** 0–11 → "Janeiro" … "Dezembro" */
export function monthNameCapitalised(index: number): string {
  const name = monthsLong[index]
  return name[0].toUpperCase() + name.slice(1)
}

/** "2026-11" → "Novembro" */
export function monthOfYearMonth(yearMonth: string): string {
  return monthNameCapitalised(Number(yearMonth.slice(5, 7)) - 1)
}

export const frequencyLabels = { monthly: 'Mensal', quarterly: 'Trimestral', yearly: 'Anual' } as const

/** "março de 2027" for the month `offset` months after `today`'s month. */
export function monthYearAfter(today: string, offset: number): string {
  const { monthIndex, year } = monthIndexPlus(today, offset)
  return `${monthsLong[monthIndex]} de ${year}`
}

/** The kind of a goal, spelled out. */
export const goalKindName = (g: { type: string; debt?: true }) =>
  g.type === 'investment' ? 'Investimento' : g.debt ? 'Dívida' : 'Poupança'

export const goalBirdNames = {
  'bee-eater': 'Abelharuco',
  jay: 'Gaio',
  kingfisher: 'Guarda-rios',
  sparrow: 'Pardal',
  owl: 'Mocho',
  eagle: 'Águia',
  cuckoo: 'Cuco',
} as const

/** "março de 2027", "Objetivo atingido" or "demora mais de 60 anos". */
export function reachText(goal: Goal, today: string, deposits: Deposit[]): string {
  const offset = reachOffset(goal, isHandledIn(deposits, goal.id, today.slice(0, 7)))
  if (offset === 'reached') return 'Objetivo atingido'
  if (offset === null) return 'demora mais de 60 anos'
  return monthYearAfter(today, offset)
}
