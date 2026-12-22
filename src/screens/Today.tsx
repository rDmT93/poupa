import { useMemo, useState } from 'react'
import { calendarDays, SPARROW_LIMIT, type Entry, type MonthBase } from '../calc/budget'
import { dayOfMonth, daysInMonth, daysOfMonth, weekdayOf } from '../calc/dates'
import { formatEuros } from '../calc/money'
import { todaySummary } from '../calc/budget'
import { birdImages } from '../birds'
import { birdNames, longDate, monthTitle, weekdayAndNumber } from '../text/pt'
import './Today.css'

interface Props {
  today: string
  base: MonthBase
  entries: Entry[] // this month's transactions
  startDate: string
}

const weekdayLetters = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] // Monday first
const legend = ['hoopoe', 'sparrow', 'kingfisher', 'magpie'] as const

export default function Today({ today, base, entries, startDate }: Props) {
  const [picked, setPicked] = useState(today)
  const summary = todaySummary(base, entries, today)
  const days = useMemo(() => daysOfMonth(today), [today])
  const calendar = calendarDays({ base, entries, today, startDate, days })
  const lastDay = daysInMonth(today)
  const leadingBlanks = (weekdayOf(days[0]) + 6) % 7 // Monday-first grid

  const over = summary.leftToday < 0
  const fill = summary.allowance > 0 ? Math.min(1, summary.spentToday / summary.allowance) : summary.spentToday > 0 ? 1 : 0

  const selected = calendar.find((d) => d.iso === picked) ?? calendar[0]
  const caption = (d: (typeof calendar)[number]) =>
    d.state === 'future'
      ? `${weekdayAndNumber(d.iso)}: ${formatEuros(d.allowance)} previstos`
      : d.state === 'untracked'
        ? `${weekdayAndNumber(d.iso)}: antes de começares`
        : `${weekdayAndNumber(d.iso)}: ${formatEuros(d.spent)}`

  const legendText: Record<(typeof legend)[number], string> = {
    hoopoe: 'sem gastos',
    sparrow: `até ${formatEuros(SPARROW_LIMIT)}`,
    kingfisher: `até ${formatEuros(Math.max(summary.allowance, SPARROW_LIMIT))}`,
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
      </div>

      <section className="today-card">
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
          <h2>{monthTitle(today)}</h2>
          <span aria-live="polite">{caption(selected)}</span>
        </div>
        <div className="today-grid today-weekdays" aria-hidden="true">
          {weekdayLetters.map((l, i) => <span key={i}>{l}</span>)}
        </div>
        <div className="today-grid">
          {Array.from({ length: leadingBlanks }, (_, i) => <span key={`b${i}`} />)}
          {calendar.map((d) => {
            const classes = ['today-day']
            if (d.bird === 'magpie') classes.push('is-over')
            if (d.iso === picked) classes.push('is-picked')
            return (
              <button
                key={d.iso}
                type="button"
                className={classes.join(' ')}
                aria-pressed={d.iso === picked}
                aria-label={caption(d) + (d.bird ? `, ${birdNames[d.bird].toLowerCase()}` : '')}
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
      </section>
    </div>
  )
}
