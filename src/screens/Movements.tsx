import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import type { Bill, Payment } from '../calc/bills'
import { calendarDays, type Entry, type MonthBase } from '../calc/budget'
import { daysOfMonth, monthOf } from '../calc/dates'
import { groupByDay } from '../calc/groups'
import { formatEuros } from '../calc/money'
import { birdImages } from '../birds'
import stork from '../birds/stork.svg'
import { incomeCategories, type Category } from '../data/categories'
import type { Transaction } from '../data/db'
import { allTransactions, deleteTransaction, restoreTransaction, updateTransaction } from '../data/transactions'
import { dayGroupLabel } from '../text/pt'
import EditTransaction from './EditTransaction'
import './Movements.css'

interface Props {
  today: string
  base: MonthBase
  entries: Entry[] // this month's transactions, for the day birds
  startDate: string
  bills: Bill[]
  payments: Payment[]
  expenseCats: Category[]
}

type Kind = 'expense' | 'bills' | 'income'
const tabs: { kind: Kind; label: string }[] = [
  { kind: 'expense', label: 'Dia a dia' },
  { kind: 'bills', label: 'Contas' },
  { kind: 'income', label: 'Entradas' },
]

export default function Movements({ today, base, entries, startDate, bills, payments, expenseCats }: Props) {
  const categoryLabel = (t: Transaction) => [...expenseCats, ...incomeCategories].find((c) => c.id === t.category)?.label
  const [kind, setKind] = useState<Kind>('expense')
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [deleted, setDeleted] = useState<Transaction | null>(null) // last deleted, for "Anular"

  const all = useLiveQuery(allTransactions, []) ?? []
  const groups = groupByDay(all.filter((t) => t.type === kind))
  const paidGroups = groupByDay(
    [...payments]
      .sort((a, b) => (a.paidOn === b.paidOn ? (b.id ?? 0) - (a.id ?? 0) : a.paidOn < b.paidOn ? 1 : -1))
      .map((p) => ({ ...p, date: p.paidOn })),
  )

  const birds = new Map(
    calendarDays({ base, entries, today, startDate, days: daysOfMonth(today) }).map((d) => [d.iso, d.bird]),
  )

  useEffect(() => {
    if (!deleted) return
    const timer = setTimeout(() => setDeleted(null), 6000)
    return () => clearTimeout(timer)
  }, [deleted])

  const sign = kind === 'income' ? '+' : ''
  const billName = (id: number) => bills.find((b) => b.id === id)?.name ?? 'Conta apagada'

  return (
    <div className="movements">
      <h1>Movimentos</h1>
      <div className="movements-tabs">
        {tabs.map((t) => (
          <button key={t.kind} type="button" aria-pressed={kind === t.kind} onClick={() => setKind(t.kind)}>
            {t.label}
          </button>
        ))}
      </div>

      {kind === 'bills' && paidGroups.length === 0 && <p className="movements-empty">Ainda não pagaste nenhuma conta fixa.</p>}

      {kind === 'bills' &&
        paidGroups.map((g) => (
          <section key={g.date} className="movements-group">
            <div className="movements-group-head">
              <h2>
                <img src={stork} alt="" />
                {dayGroupLabel(g.date, today)}
              </h2>
              <span>{formatEuros(g.total)}</span>
            </div>
            <div className="movements-list">
              {g.items.map((p) => (
                <div key={p.id} className="movements-static">
                  <span className="movements-name">
                    <span>{billName(p.billId)}</span>
                    <small>Conta fixa</small>
                  </span>
                  <span className="movements-value">{formatEuros(p.amount)}</span>
                </div>
              ))}
            </div>
          </section>
        ))}

      {kind !== 'bills' && groups.length === 0 && (
        <p className="movements-empty">
          {kind === 'expense' ? 'Ainda não registaste nenhuma despesa.' : 'Ainda não registaste nenhuma entrada.'}
        </p>
      )}

      {kind !== 'bills' && groups.map((g) => {
        const bird = kind === 'income' ? 'hen' : monthOf(g.date) === monthOf(today) ? birds.get(g.date) : null
        return (
          <section key={g.date} className="movements-group">
            <div className="movements-group-head">
              <h2>
                {bird && <img src={birdImages[bird]} alt="" />}
                {dayGroupLabel(g.date, today)}
              </h2>
              <span>{sign}{formatEuros(g.total)}</span>
            </div>
            <div className="movements-list">
              {g.items.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-label={`Editar ${t.note ?? categoryLabel(t) ?? 'movimento'}, ${sign}${formatEuros(t.amount)}`}
                  onClick={() => setEditing(t)}
                >
                  <span className="movements-name">
                    <span>{t.note ?? categoryLabel(t) ?? 'Sem descrição'}</span>
                    {t.note && categoryLabel(t) && <small>{categoryLabel(t)}</small>}
                  </span>
                  <span className="movements-value">{sign}{formatEuros(t.amount)}</span>
                </button>
              ))}
            </div>
          </section>
        )
      })}

      {editing && (
        <EditTransaction
          expenseCats={expenseCats}
          transaction={editing}
          today={today}
          onClose={() => setEditing(null)}
          onSave={async (changes) => {
            await updateTransaction(editing.id!, changes)
            setEditing(null)
          }}
          onDelete={async () => {
            await deleteTransaction(editing.id!)
            setDeleted(editing)
            setEditing(null)
          }}
        />
      )}

      {deleted && (
        <div className="movements-undo" role="status">
          <span>Movimento apagado</span>
          <button
            type="button"
            onClick={async () => {
              await restoreTransaction(deleted)
              setDeleted(null)
            }}
          >
            Anular
          </button>
        </div>
      )}
    </div>
  )
}
