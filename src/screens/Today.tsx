import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import type { DueItem } from '../calc/bills'
import { calendarDays, SPARROW_SHARE, sparrowLimit, type Entry, type MonthBase } from '../calc/budget'
import { dayOfMonth, daysInMonth, daysOfMonth, monthOf, weekdayOf } from '../calc/dates'
import { shiftMonth } from '../calc/monthEnd'
import { transactionsOfMonth } from '../data/transactions'
import { formatEuros, formatEurosShort } from '../calc/money'
import { todaySummary } from '../calc/budget'
import { birdImages } from '../birds'
import { birdNames, longDate, monthTitle, weekdayAndNumber, weekdayLower } from '../text/pt'
import './Today.css'

interface Props {
  today: string
  base: MonthBase
  entries: Entry[] // this month's transactions
  startDate: string
  baseFor: (month: string) => MonthBase // the month's money, for the calendar of past months
  earliestMonth: string // the oldest month with records: the calendar does not go further back
  onOpenSettings: () => void
  upcoming: DueItem[] // unpaid bills due soonest
  onOpenBills: () => void
  onOpenBirds: () => void
}

const weekdayLetters = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] // Monday first
const legend = ['hoopoe', 'sparrow', 'kingfisher', 'magpie'] as const

/**
 * Background of a day, palette colours only: Céu while little is spent (up to the sparrow limit), the
 * secondary-button tone while within the allowance, and above it a run from that tone to Crista, which it
 * reaches once over by a whole allowance. The card and the calendar days share it.
 */
/** Share of Crista that a day just over its allowance already has, so it differs from a day within it. */
const OVER_START = 0.25

const orange = (share: number) => `color-mix(in srgb, var(--crest) ${Math.round(share * 100)}%, var(--button-secondary))`

function dayTone(spent: number, allowance: number): string {
  const limit = Math.max(allowance, 0)
  if (spent <= sparrowLimit(allowance)) return 'var(--sky)'
  if (spent <= limit) return 'var(--button-secondary)'
  return orange(OVER_START + (1 - OVER_START) * Math.min(1, (spent - limit) / (limit || 1)))
}

export default function Today({ today, base, entries, startDate, baseFor, earliestMonth, onOpenSettings, upcoming, onOpenBills, onOpenBirds }: Props) {
  // the chosen day; when today changes (a new day, or the simulated day moving) today is selected again
  const [choice, setChoice] = useState({ forToday: today, iso: today })
  const picked = choice.forToday === today ? choice.iso : today
  const setPicked = (iso: string) => setChoice({ forToday: today, iso })
  const summary = todaySummary(base, entries, today)
  // the calendar can show earlier months, back to where there are records
  const currentMonth = monthOf(today)
  const [viewing, setViewing] = useState({ forMonth: currentMonth, month: currentMonth })
  const viewMonth = viewing.forMonth === currentMonth && viewing.month >= earliestMonth ? viewing.month : currentMonth
  const viewingPast = viewMonth !== currentMonth
  const pastEntries = useLiveQuery(() => (viewingPast ? transactionsOfMonth(`${viewMonth}-01`) : []), [viewMonth, viewingPast])
  const goToMonth = (month: string) => {
    setViewing({ forMonth: currentMonth, month })
    setChoice({ forToday: today, iso: month === currentMonth ? today : `${month}-01` })
  }
  const days = useMemo(() => daysOfMonth(`${viewMonth}-01`), [viewMonth])
  const calendar = calendarDays({
    base: viewingPast ? baseFor(viewMonth) : base,
    entries: viewingPast ? (pastEntries ?? []) : entries,
    today,
    startDate,
    days,
  })
  const lastDay = daysInMonth(today)
  const leadingBlanks = (weekdayOf(days[0]) + 6) % 7 // Monday-first grid

  const over = summary.leftToday < 0
  const fill = summary.allowance > 0 ? Math.min(1, summary.spentToday / summary.allowance) : summary.spentToday > 0 ? 1 : 0

  const selected = calendar.find((d) => d.iso === picked) ?? calendar[0]
  const caption = (d: (typeof calendar)[number]) =>
    d.state === 'future'
      ? `${weekdayAndNumber(d.iso)}: ${formatEuros(d.allowance)} previstos`
      : d.state === 'untracked'
        ? `${weekdayAndNumber(d.iso)}: ${d.spent > 0 ? `${formatEuros(d.spent)}, ` : ''}antes de começares`
        : `${weekdayAndNumber(d.iso)}: ${formatEuros(d.spent)}`

  const legendText: Record<(typeof legend)[number], string> = {
    hoopoe: 'sem gastos',
    sparrow: `até ${formatEuros(sparrowLimit(summary.allowance))} (${Math.round(SPARROW_SHARE * 100)} %)`,
    kingfisher: `até ${formatEuros(Math.max(summary.allowance, 0))}`,
    magpie: 'acima',
  }

  return (
    <div className="today">
      <div className="today-head">
        <span className="today-brand">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="34" height="34" />
          Poupa
        </span>
        <span className="today-date">{longDate(today)}</span>
        <button type="button" className="today-settings" aria-label="Definições" onClick={onOpenSettings}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </svg>
        </button>
      </div>

      <section className="today-card" style={{ background: dayTone(summary.spentToday, summary.allowance) }}>
        <h1>{over ? 'Passaste da folga de hoje' : 'Ainda podes gastar hoje'}</h1>
        <div className="today-bird">
          <img src={birdImages[summary.bird]} alt={`${birdNames[summary.bird]}, a ave de hoje`} />
        </div>
        <div className="today-value">{formatEuros(Math.abs(summary.leftToday))}</div>
        <div className="today-bar" aria-hidden="true">
          <div style={{ width: `${fill * 100}%` }} />
        </div>
        <div className="today-sub">
          <span>Gastaste {formatEuros(summary.spentToday)} de {formatEuros(Math.max(summary.allowance, 0))}</span>
          <span>{formatEuros(summary.remaining)} até dia {lastDay}</span>
        </div>
      </section>

      <section className="today-calendar">
        <div className="today-calendar-head">
          <h2 className="today-month">
            <button
              type="button"
              aria-label="Mês anterior"
              disabled={viewMonth <= earliestMonth}
              onClick={() => goToMonth(shiftMonth(viewMonth, -1))}
            >
              ‹
            </button>
            <span>{monthTitle(`${viewMonth}-01`)}{viewMonth.slice(0, 4) !== currentMonth.slice(0, 4) ? ` ${viewMonth.slice(0, 4)}` : ''}</span>
            <button
              type="button"
              aria-label="Mês seguinte"
              disabled={!viewingPast}
              onClick={() => goToMonth(shiftMonth(viewMonth, 1))}
            >
              ›
            </button>
          </h2>
          <span aria-live="polite">{caption(selected)}</span>
        </div>
        <div className="today-grid today-weekdays" aria-hidden="true">
          {weekdayLetters.map((l, i) => <span key={i}>{l}</span>)}
        </div>
        <div className="today-grid">
          {Array.from({ length: leadingBlanks }, (_, i) => <span key={`b${i}`} />)}
          {calendar.map((d) => {
            const classes = ['today-day']
            if (d.iso === picked) classes.push('is-picked')
            return (
              <button
                key={d.iso}
                type="button"
                className={classes.join(' ')}
                aria-pressed={d.iso === picked}
                aria-label={caption(d) + (d.bird ? `, ${birdNames[d.bird].toLowerCase()}` : '')}
                style={d.state === 'tracked' ? { background: dayTone(d.spent, d.allowance) } : undefined}
                onClick={() => setPicked(d.iso)}
              >
                {d.bird ? <img src={birdImages[d.bird]} alt="" /> : <span>{dayOfMonth(d.iso)}</span>}
              </button>
            )
          })}
        </div>
        <div className="today-legend">
          {legend.map((b) => (
            <span key={b}>
              <img src={birdImages[b]} alt="" />
              {birdNames[b]}: {legendText[b]}
            </span>
          ))}
        </div>
        <button type="button" className="today-birds-link" onClick={onOpenBirds}>O que significa cada ave</button>
      </section>

      {upcoming.length > 0 && (
        <section className="today-bills">
          <div className="today-bills-head">
            <h2>Contas a chegar</h2>
            <button type="button" onClick={onOpenBills}>Ver todas</button>
          </div>
          <div className="today-bills-list">
            {upcoming.map((item) => (
              <div key={item.bill.id}>
                <span>{item.bill.name}, {weekdayLower(item.date)}</span>
                <strong>
                  {item.bill.kind === 'variable' ? 'cerca de ' : ''}
                  {formatEurosShort(item.forecast)}
                </strong>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
