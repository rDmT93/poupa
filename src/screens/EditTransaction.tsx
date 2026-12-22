import { useMemo, useState } from 'react'
import { formatEuros, parseEuros } from '../calc/money'
import { incomeCategories, type Category } from '../data/categories'
import type { Transaction } from '../data/db'
import { dayOption, recentDays } from '../text/pt'
import './EditTransaction.css'

interface Props {
  transaction: Transaction
  today: string
  expenseCats: Category[]
  onSave: (changes: Pick<Transaction, 'amount' | 'category' | 'date' | 'note'>) => void
  onDelete: () => void
  onClose: () => void
}

/** "4,00" – the amount as the user would type it (no currency sign or thousands dots). */
const amountToText = (cents: number) => formatEuros(cents).replace(/[.\s€]|\u00a0/g, '')

export default function EditTransaction({ transaction: t, today, expenseCats, onSave, onDelete, onClose }: Props) {
  const [note, setNote] = useState(t.note ?? '')
  const [amountText, setAmountText] = useState(amountToText(t.amount))
  const [category, setCategory] = useState(t.category ?? '')
  const [date, setDate] = useState(t.date)

  const categories = t.type === 'expense' ? expenseCats : incomeCategories
  const amount = parseEuros(amountText)
  const days = useMemo(() => {
    const list = recentDays(today, 31)
    // a transaction older than 31 days keeps its own day in the list
    return list.some((d) => d.iso === t.date) ? list : [...list, { iso: t.date, label: dayOption(t.date, today) }]
  }, [today, t.date])

  return (
    <div className="edit-backdrop" onClick={onClose}>
      <section className="edit-sheet" role="dialog" aria-label="Editar movimento" onClick={(e) => e.stopPropagation()}>
        <div className="edit-head">
          <h2>Editar movimento</h2>
          <button type="button" onClick={onClose}>Cancelar</button>
        </div>

        <label htmlFor="edit-note">Descrição</label>
        <input id="edit-note" value={note} placeholder="Opcional" onChange={(e) => setNote(e.target.value)} />

        <div className="edit-pair">
          <div>
            <label htmlFor="edit-amount">Valor em euros</label>
            <input id="edit-amount" inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-category">Categoria</label>
            <select id="edit-category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {category === '' && <option value="">Sem categoria</option>}
              {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
        </div>

        <label htmlFor="edit-date">Dia</label>
        <select id="edit-date" value={date} onChange={(e) => setDate(e.target.value)}>
          {days.map((d) => <option key={d.iso} value={d.iso}>{d.label}</option>)}
        </select>

        <button
          type="button"
          className="edit-save"
          disabled={amount === null || amount <= 0}
          onClick={() => amount !== null && amount > 0 && onSave({ amount, category: category || undefined, date, note: note.trim() || undefined })}
        >
          Guardar alterações
        </button>
        <button type="button" className="edit-delete" onClick={onDelete}>Apagar movimento</button>
      </section>
    </div>
  )
}
