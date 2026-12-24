import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import type { Bill, Payment } from '../calc/bills'
import { depositDate, type Deposit, type Goal } from '../calc/goals'
import { birdFor, calendarDays, type Entry, type MonthBase } from '../calc/budget'
import { daysOfMonth, monthOf } from '../calc/dates'
import { groupByDay } from '../calc/groups'
import { activeFilterCount, emptyFilter, matchesFilter, type MovementFilter } from '../calc/movementFilter'
import { formatEuros } from '../calc/money'
import { birdImages, goalBirdImages } from '../birds'
import stork from '../birds/stork.svg'
import swallow from '../birds/swallow.svg'
import { incomeCategories, type Category } from '../data/categories'
import type { Transaction } from '../data/db'
import { allTransactions, deleteTransaction, restoreTransaction, updateTransaction } from '../data/transactions'
import { dayGroupLabel } from '../text/pt'
import EditTransaction from './EditTransaction'
import CategoryIcon from '../components/CategoryIcon'
import MovementSearch from './MovementSearch'
import Summary from './Summary'
import './Movements.css'

interface Props {
  today: string
  base: MonthBase
  entries: Entry[] // this month's transactions, for the day birds
  startDate: string
  bills: Bill[]
  payments: Payment[]
  goals: Goal[]
  deposits: Deposit[]
  expenseCats: Category[]
}

type Kind = 'all' | 'expense' | 'bills' | 'goals' | 'income'
/** A transaction or a bill payment, for the list that shows everything. */
type AnyMovement =
  | { source: 'transaction'; date: string; amount: number; t: Transaction }
  | { source: 'payment'; date: string; amount: number; p: Payment }
  | { source: 'deposit'; date: string; amount: number; d: Deposit }

const tabs: { kind: Kind; label: string }[] = [
  { kind: 'all', label: 'Tudo' },
  { kind: 'expense', label: 'Dia a dia' },
  { kind: 'bills', label: 'Contas' },
  { kind: 'goals', label: 'Objetivos' },
  { kind: 'income', label: 'Entradas' },
]

export default function Movements({ today, base, entries, startDate, bills, payments, goals, deposits, expenseCats }: Props) {
  const categoryLabel = (t: Transaction) => [...expenseCats, ...incomeCategories].find((c) => c.id === t.category)?.label
  const [kind, setKind] = useState<Kind>('all')
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [filter, setFilter] = useState<MovementFilter>(emptyFilter)
  const [deleted, setDeleted] = useState<Transaction | null>(null) // last deleted, for "Anular"

  const filtering = activeFilterCount(filter) > 0
  const stored = useLiveQuery(allTransactions, []) ?? []
  const billName = (id: number) => bills.find((b) => b.id === id)?.name ?? 'Conta apagada'
  const goalOf = (id: number) => goals.find((g) => g.id === id)
  // search and filters: every kind of movement is matched on its own name, note, category and type
  const all = stored.filter((t) =>
    matchesFilter({ date: t.date, amount: t.amount, category: t.category, texts: [t.note ?? '', categoryLabel(t) ?? '', t.type === 'income' ? 'Entrada' : 'Despesa'] }, filter),
  )
  const shownPayments = payments.filter((p) =>
    matchesFilter({ date: p.paidOn, amount: p.amount, texts: [billName(p.billId), 'Conta fixa'] }, filter),
  )
  const groups = groupByDay(all.filter((t) => t.type === kind))
  const paidGroups = groupByDay(
    [...shownPayments]
      .sort((a, b) => (a.paidOn === b.paidOn ? (b.id ?? 0) - (a.id ?? 0) : a.paidOn < b.paidOn ? 1 : -1))
      .map((p) => ({ ...p, date: p.paidOn })),
  )

  // money put into goals (an ignored month puts nothing in, so it is not a movement)
  const goalMovements = [...deposits]
    .filter((d) => d.amount > 0)
    .filter((d) => matchesFilter({ date: depositDate(d), amount: d.amount, texts: [goalOf(d.goalId)?.name ?? 'Objetivo apagado', 'Objetivo', d.kind === 'extra' ? 'valor extra' : ''] }, filter))
    .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
    .map((d): AnyMovement => ({ source: 'deposit', date: depositDate(d), amount: d.amount, d }))
  const byNewestDay = (a: AnyMovement, b: AnyMovement) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1)
  const goalGroups = groupByDay(goalMovements.sort(byNewestDay))

  // every kind at once, newest day first (the sort is stable, so the order within a day is kept)
  const everything = groupByDay<AnyMovement>(
    [
      ...all.map((t): AnyMovement => ({ source: 'transaction', date: t.date, amount: t.amount, t })),
      ...[...shownPayments]
        .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
        .map((p): AnyMovement => ({ source: 'payment', date: p.paidOn, amount: p.amount, p })),
      ...goalMovements,
    ].sort(byNewestDay),
  )

  const monthDays = calendarDays({ base, entries, today, startDate, days: daysOfMonth(today) })
  // the bird of each day (day headers in "Dia a dia") and the allowance each day had (a bird for every expense)
  const birds = new Map(monthDays.map((d) => [d.iso, d.bird]))
  const allowances = new Map(monthDays.map((d) => [d.iso, d.allowance]))

  useEffect(() => {
    if (!deleted) return
    const timer = setTimeout(() => setDeleted(null), 6000)
    return () => clearTimeout(timer)
  }, [deleted])

  const matchCount =
    kind === 'all'
      ? everything.reduce((n, g) => n + g.items.length, 0)
      : kind === 'goals'
        ? goalMovements.length
        : kind === 'bills'
          ? shownPayments.length
          : groups.reduce((n, g) => n + g.items.length, 0)
  const sign = kind === 'income' ? '+' : ''

  /** One row of the mixed lists: the name, its type underneath and the type's bird on the right. */
  const renderRow = (m: AnyMovement) => {
    if (m.source === 'transaction') {
      const income = m.t.type === 'income'
      const name = m.t.note ?? categoryLabel(m.t) ?? 'Sem descrição'
      const type = income ? 'Entrada' : 'Despesa'
      const category = m.t.note ? categoryLabel(m.t) : undefined
      // the bird follows this expense alone against that day's allowance (none outside this month)
      const allowance = allowances.get(m.t.date)
      const bird = income ? 'hen' : monthOf(m.t.date) === monthOf(today) && allowance !== undefined ? birdFor({ type: 'expense', amount: m.amount, dayTotal: m.amount, allowance }) : null
      return (
        <button
          key={`t${m.t.id}`}
          type="button"
          aria-label={`Editar ${name}, ${income ? 'entrada de ' : ''}${formatEuros(m.amount)}`}
          onClick={() => setEditing(m.t)}
        >
          <span className="movements-lead">
            <CategoryIcon id={m.t.category} />
            <span className="movements-name">
              <span>{name}</span>
              <small>{category ? `${type} · ${category}` : type}</small>
            </span>
          </span>
          <span className="movements-end">
            <span className="movements-value">{income ? '+' : ''}{formatEuros(m.amount)}</span>
            {bird && <img src={birdImages[bird]} alt="" />}
          </span>
        </button>
      )
    }
    const payment = m.source === 'payment'
    const goal = m.source === 'deposit' ? goalOf(m.d.goalId) : undefined
    const name = payment ? billName(m.p.billId) : (goal?.name ?? 'Objetivo apagado')
    const type = payment ? 'Conta fixa' : m.d.kind === 'extra' ? 'Objetivo · valor extra' : 'Objetivo'
    return (
      <div key={payment ? `p${m.p.id}` : `d${m.d.id}`} className="movements-static">
        <span className="movements-lead">
          <CategoryIcon id={payment ? 'bill' : 'goal'} />
          <span className="movements-name">
            <span>{name}</span>
            <small>{type}</small>
          </span>
        </span>
        <span className="movements-end">
          <span className="movements-value">{formatEuros(m.amount)}</span>
          <img src={payment ? stork : goalBirdImages['bee-eater']} alt="" />
        </span>
      </div>
    )
  }

  return (
    <div className="movements">
      <header>
        <div>
          <h1>Movimentos</h1>
          <div className="movements-links">
            <button type="button" className="movements-summary" onClick={() => setSummaryOpen(true)}>Resumo do mês</button>
            <button type="button" className="movements-summary" aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)}>
              Pesquisar{filtering ? ` (${activeFilterCount(filter)})` : ''}
            </button>
          </div>
        </div>
        <img src={swallow} alt="" />
      </header>
      {(searchOpen || filtering) && (
        <MovementSearch filter={filter} onChange={setFilter} categories={[...expenseCats, ...incomeCategories]} matches={matchCount} />
      )}
      <div className="movements-tabs">
        {tabs.map((t) => (
          <button key={t.kind} type="button" aria-pressed={kind === t.kind} onClick={() => setKind(t.kind)}>
            {t.label}
          </button>
        ))}
      </div>

      {!filtering && kind === 'all' && everything.length === 0 && <p className="movements-empty">Ainda não registaste nenhum movimento.</p>}

      {kind === 'all' &&
        everything.map((g) => (
          <section key={g.date} className="movements-group">
            <div className="movements-group-head">
              <h2>{dayGroupLabel(g.date, today)}</h2>
            </div>
            <div className="movements-list">{g.items.map(renderRow)}</div>
          </section>
        ))}

      {!filtering && kind === 'goals' && goalGroups.length === 0 && <p className="movements-empty">Ainda não guardaste nada em nenhum objetivo.</p>}

      {kind === 'goals' &&
        goalGroups.map((g) => (
          <section key={g.date} className="movements-group">
            <div className="movements-group-head">
              <h2>
                <img src={goalBirdImages['bee-eater']} alt="" />
                {dayGroupLabel(g.date, today)}
              </h2>
              <span>{formatEuros(g.total)}</span>
            </div>
            <div className="movements-list">{g.items.map(renderRow)}</div>
          </section>
        ))}

      {!filtering && kind === 'bills' && paidGroups.length === 0 && <p className="movements-empty">Ainda não pagaste nenhuma conta fixa.</p>}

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

      {!filtering && (kind === 'expense' || kind === 'income') && groups.length === 0 && (
        <p className="movements-empty">
          {kind === 'expense' ? 'Ainda não registaste nenhuma despesa.' : 'Ainda não registaste nenhuma entrada.'}
        </p>
      )}

      {(kind === 'expense' || kind === 'income') && groups.map((g) => {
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
                  <span className="movements-lead">
                    <CategoryIcon id={t.category} />
                    <span className="movements-name">
                      <span>{t.note ?? categoryLabel(t) ?? 'Sem descrição'}</span>
                      {t.note && categoryLabel(t) && <small>{categoryLabel(t)}</small>}
                    </span>
                  </span>
                  <span className="movements-value">{sign}{formatEuros(t.amount)}</span>
                </button>
              ))}
            </div>
          </section>
        )
      })}

      {summaryOpen && <Summary today={today} startDate={startDate} expenseCats={expenseCats} onClose={() => setSummaryOpen(false)} />}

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
