import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { depositDate } from '../calc/goals'
import { dayOfMonth, monthOf } from '../calc/dates'
import { formatEuros } from '../calc/money'
import { shiftMonth } from '../calc/monthEnd'
import { compareCategories, monthTotals } from '../calc/summary'
import type { Category } from '../data/categories'
import { db } from '../data/db'
import CategoryIcon from '../components/CategoryIcon'
import { monthOfYearMonth } from '../text/pt'
import './Summary.css'

interface Props {
  today: string
  startDate: string
  expenseCats: Category[]
  onClose: () => void
}

const monthTitle = (month: string) => `${monthOfYearMonth(month)} de ${month.slice(0, 4)}`

/** "+12,00 €" / "−8,00 €" with an arrow, so the direction never depends on colour alone. */
function changeText(change: number, isNew: boolean, previousName: string): string {
  if (isNew) return `novo, não gastaste em ${previousName}`
  if (change === 0) return `igual a ${previousName}`
  return `${change > 0 ? '▲ +' : '▼ −'}${formatEuros(Math.abs(change))} face a ${previousName}`
}

export default function Summary({ today, startDate, expenseCats, onClose }: Props) {
  const thisMonth = monthOf(today)
  const [month, setMonth] = useState(thisMonth)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const previous = shiftMonth(month, -1)
  // the oldest month with anything in it, so the arrows know where to stop
  const earliest = useLiveQuery(async () => {
    const [first] = await db.transactions.orderBy('date').limit(1).toArray()
    return [monthOf(startDate), first ? monthOf(first.date) : null].filter((m): m is string => !!m).sort()[0]
  }, [startDate]) ?? monthOf(startDate)

  const entries = useLiveQuery(
    async () => (await db.transactions.where('date').between(`${previous}-01`, `${month}-32`, true, true).toArray()),
    [month],
  ) ?? []
  const payments = useLiveQuery(async () => (await db.payments.toArray()).filter((p) => monthOf(p.paidOn) === month), [month]) ?? []
  const deposits = useLiveQuery(() => db.deposits.toArray(), []) ?? []

  // a month that is still running is compared with the same stretch of the one before
  const running = month === thisMonth
  const throughDay = running ? dayOfMonth(today) : undefined
  const current = monthTotals(entries, month)
  const before = monthTotals(entries, previous, throughDay)
  const rows = compareCategories(current, before)
  const biggest = Math.max(1, ...rows.map((r) => r.total))
  const labelOf = (id: string) => (id === '' ? 'Sem categoria' : (expenseCats.find((c) => c.id === id)?.label ?? 'Outra'))

  const billsPaid = payments.reduce((sum, p) => sum + p.amount, 0)
  const saved = deposits.filter((d) => monthOf(depositDate(d)) === month).reduce((sum, d) => sum + d.amount, 0)
  const previousName = monthOfYearMonth(previous).toLowerCase()
  const comparedWith = running ? `${previousName} até ao dia ${throughDay}` : previousName
  // no comparison with a month from before the first record
  const canCompare = previous >= earliest
  const spentChange = current.spent - before.spent
  const hasData = current.spent > 0 || current.income > 0 || billsPaid > 0 || saved > 0

  return (
    <div className="summary" role="dialog" aria-modal="true" aria-label="Resumo do mês">
      <div className="summary-top">
        <h1>Resumo do mês</h1>
        <button type="button" onClick={onClose}>Fechar</button>
      </div>

      <div className="summary-month">
        <button type="button" aria-label="Mês anterior" disabled={month <= earliest} onClick={() => setMonth(previous)}>‹</button>
        <strong>{monthTitle(month)}</strong>
        <button type="button" aria-label="Mês seguinte" disabled={month >= thisMonth} onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
      </div>

      {!hasData ? (
        <p className="summary-empty">Não há movimentos neste mês.</p>
      ) : (
        <>
          <div className="summary-totals">
            <div>
              <span>Despesas</span>
              <strong>{formatEuros(current.spent)}</strong>
            </div>
            <div>
              <span>Entradas</span>
              <strong>{formatEuros(current.income)}</strong>
            </div>
          </div>
          <p className="summary-compare">
            {!canCompare
              ? 'Este é o primeiro mês com registos, por isso ainda não há com que comparar.'
              : before.spent === 0 && current.spent === 0
                ? 'Sem despesas registadas.'
                : spentChange === 0
                  ? `Gastaste o mesmo que em ${comparedWith}.`
                  : `${spentChange > 0 ? '▲' : '▼'} Gastaste ${formatEuros(Math.abs(spentChange))} ${spentChange > 0 ? 'a mais' : 'a menos'} do que em ${comparedWith}.`}
          </p>
          {(billsPaid > 0 || saved > 0) && (
            <p className="summary-extra">
              {billsPaid > 0 && <span>Contas fixas pagas: <strong>{formatEuros(billsPaid)}</strong></span>}
              {saved > 0 && <span>Guardado em objetivos: <strong>{formatEuros(saved)}</strong></span>}
            </p>
          )}

          {rows.length > 0 && (
            <>
              <h2>Despesas por categoria</h2>
              <ul className="summary-list">
                {rows.map((r) => (
                  <li key={r.category || 'none'}>
                    <div className="summary-row">
                      <span className="summary-name"><CategoryIcon id={r.category || undefined} size={20} />{labelOf(r.category)}</span>
                      <strong>{formatEuros(r.total)}</strong>
                    </div>
                    <div className="summary-bar" aria-hidden="true">
                      <span style={{ width: `${Math.round((r.total / biggest) * 100)}%` }} />
                    </div>
                    <small>
                      {current.spent > 0 && r.total > 0 && `${Math.round((r.total / current.spent) * 100)} % das despesas${canCompare ? ' · ' : ''}`}
                      {canCompare ? changeText(r.change, r.isNew, previousName) : ''}
                    </small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  )
}
