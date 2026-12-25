import { useState } from 'react'
import type { Entry } from '../calc/budget'
import { budgetRows, budgetTotals, isBuiltIn, monthProgress, resolveName, type Budget } from '../calc/budgets'
import { dayOfMonth } from '../calc/dates'
import { formatEuros, formatEurosShort, parseEuros, toInputText } from '../calc/money'
import { goalBirdImages } from '../birds'
import CategoryIcon from '../components/CategoryIcon'
import { expenseCategories } from '../data/categories'
import { playBudgetSound } from '../audio/goal-sound'
import { addBudget, updateBudget } from '../data/budgets'
import './EditTransaction.css'
import './Budgets.css'

interface Props {
  today: string
  budgets: Budget[]
  entries: Entry[] // this month's transactions
  adding: boolean
  onAddingChange: (adding: boolean) => void
  notify: (message: string) => void
}

export default function Budgets({ adding, onAddingChange, today, budgets, entries, notify }: Props) {
  const [picked, setPicked] = useState<{ budget?: Budget } | null>(null)
  // the + button of the shell asks for a new item through `adding`
  const form = adding ? {} : picked
  const setForm = (next: { budget?: Budget } | null) => {
    setPicked(next)
    if (!next) onAddingChange(false)
  }

  const rows = budgetRows(budgets, entries, today)
  const { limit, left } = budgetTotals(rows)
  const progress = monthProgress(today) * 100

  return (
    <div className="budgets">
      <header>
        <img src={goalBirdImages.owl} alt="" />
        <h1>Orçamentos</h1>
        {budgets.length === 0 ? (
          <p>Define um limite por mês para as categorias em que queres ficar de olho.</p>
        ) : (
          <>
            <div className="budgets-total">
              <strong>{left >= 0 ? `Restam ${formatEurosShort(left)} de ${formatEurosShort(limit)}` : `${formatEurosShort(-left)} a mais, de ${formatEurosShort(limit)}`}</strong>
              <span className="budgets-today"><i aria-hidden="true" />dia {dayOfMonth(today)}</span>
            </div>
            <p>Laranja: gastas mais depressa do que o mês passa.</p>
          </>
        )}
      </header>

      <div className="budgets-list">
        {rows.map((r) => (
          <button
            key={r.budget.id}
            type="button"
            className="budgets-row"
            aria-label={`Editar ${r.budget.name}, limite de ${formatEurosShort(r.budget.limit)}`}
            onClick={() => setForm({ budget: r.budget })}
          >
            <span className="budgets-row-top">
              <span className="budgets-name"><CategoryIcon id={r.budget.category} size={20} />{r.budget.name}</span>
              <span>{r.over ? `${formatEuros(-r.left)} a mais` : formatEuros(r.left)}</span>
            </span>
            <span className={`budgets-bar${r.fast ? ' is-fast' : ''}`} aria-hidden="true">
              <span style={{ width: `${r.filled * 100}%` }} />
              <i style={{ left: `${progress}%` }} />
            </span>
            <span className="budgets-row-bottom">
              <span>
                {formatEuros(r.spent)} gastos de {formatEurosShort(r.budget.limit)}
                {r.fast && !r.over ? ' · mais depressa que o mês' : ''}
              </span>
              <span>Editar</span>
            </span>
          </button>
        ))}
      </div>

      <button type="button" className="budgets-add" onClick={() => setForm({})}>Nova categoria</button>

      {form && (
        <BudgetSheet
          budget={form.budget}
          budgets={budgets}
          entries={entries}
          onClose={() => setForm(null)}
          onSave={async (name, value) => {
            if (form.budget) {
              await updateBudget(form.budget, { name, limit: value })
            } else if ((await addBudget(name, value)) === 'exists') {
              return false
            }
            if (!form.budget) void playBudgetSound() // the owl, only for a new budget
            setForm(null)
            notify('Orçamento guardado')
            return true
          }}
        />
      )}
    </div>
  )
}

interface SheetProps {
  budget?: Budget
  budgets: Budget[]
  entries: Entry[]
  onClose: () => void
  onSave: (name: string, limit: number) => Promise<boolean>
}

function BudgetSheet({ budget, budgets, entries, onClose, onSave }: SheetProps) {
  const [name, setName] = useState(budget?.name ?? '')
  const [limitText, setLimitText] = useState(budget ? toInputText(budget.limit) : '')
  const [duplicate, setDuplicate] = useState(false)

  const limit = parseEuros(limitText) ?? 0
  const locked = budget !== undefined && isBuiltIn(budget.category)
  const category = budget ? budget.category : resolveName(name, []).category
  const spent = category
    ? entries.filter((e) => e.type === 'expense' && e.category === category).reduce((s, e) => s + e.amount, 0)
    : 0
  const exists = !budget && resolveName(name, budgets).existing !== null
  const ready = name.trim() !== '' && limit > 0 && !exists
  const free = expenseCategories.filter((c) => !budgets.some((b) => b.category === c.id))

  const hint = exists || duplicate
    ? 'Já tens um orçamento com este nome.'
    : limit === 0
      ? 'Escreve um nome e um limite para guardar.'
      : spent > limit
        ? `Já gastaste ${formatEuros(spent)}, mais ${formatEuros(spent - limit)} do que este limite.`
        : spent > 0
          ? `Já gastaste ${formatEuros(spent)}. Ficam ${formatEuros(limit - spent)}.`
          : `Podes gastar ${formatEuros(limit)} por mês.`

  return (
    <div className="edit-backdrop" onClick={onClose}>
      <section className="edit-sheet" role="dialog" aria-label={budget ? 'Editar categoria' : 'Nova categoria'} onClick={(e) => e.stopPropagation()}>
        <div className="edit-head">
          <h2>{budget ? 'Editar categoria' : 'Nova categoria'}</h2>
          <button type="button" onClick={onClose}>Cancelar</button>
        </div>

        <label htmlFor="budget-name">Nome</label>
        <input
          id="budget-name"
          placeholder="Animais, prendas, educação…"
          value={name}
          readOnly={locked}
          onChange={(e) => { setName(e.target.value); setDuplicate(false) }}
        />
        {!budget && free.length > 0 && (
          <div className="budgets-chips">
            {free.map((c) => (
              <button key={c.id} type="button" onClick={() => setName(c.label)}><CategoryIcon id={c.id} size={18} />{c.label}</button>
            ))}
          </div>
        )}

        <label htmlFor="budget-limit">Limite por mês, em euros</label>
        <input id="budget-limit" inputMode="decimal" placeholder="0" value={limitText} onChange={(e) => setLimitText(e.target.value.replace(/[^\d,.]/g, ''))} />

        <p className="budgets-hint" aria-live="polite">{hint}</p>

        <button
          type="button"
          className="edit-save"
          disabled={!ready}
          onClick={async () => { if (!(await onSave(name, limit))) setDuplicate(true) }}
        >
          Guardar
        </button>
      </section>
    </div>
  )
}
