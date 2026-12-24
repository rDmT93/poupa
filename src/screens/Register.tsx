import { useEffect, useMemo, useState } from 'react'
import { previewRegistration, type BirdId, type Entry, type MonthBase, type Preview } from '../calc/budget'
import { pressKey, rawToCents } from '../calc/keypad'
import { formatEuros } from '../calc/money'
import CategoryIcon from '../components/CategoryIcon'
import { incomeCategories, type Category } from '../data/categories'
import { playBillSound } from '../audio/bill-sound'
import { playBirdSound } from '../audio/bird-sound'
import { addBill } from '../data/bills'
import { addTransaction } from '../data/transactions'
import BillForm from './BillForm'
import { birdMeanings, birdNames, monthsLong, recentDays, weekdayAndDay } from '../text/pt'
import { birdImages } from '../birds'
import './Register.css'

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del']

interface Props {
  today: string
  base: MonthBase
  entries: Entry[] // this month's saved transactions
  expenseCats: Category[]
  onClose: () => void
  onSaved: (kind: 'expense' | 'income' | 'bill') => void
}

/** The two lines under the bird: what this does to today, and to the days after. */
function impactText(p: Preview, amount: number, date: string) {
  const eur = formatEuros
  if (p.kind === 'previous-month') {
    return { warn: false, headline: `Conta para ${monthsLong[p.month]}`, detail: 'A folga deste mês não muda.' }
  }
  if (p.kind === 'income') {
    return {
      warn: false,
      headline: amount === 0 ? 'Quanto recebeste?' : `Mais ${eur(amount)} em ${monthsLong[p.month]}`,
      detail:
        amount === 0
          ? 'O que entra reparte-se pelos dias que faltam.'
          : p.tomorrow === null
            ? 'É o último dia do mês.'
            : `A partir de amanhã: ${eur(p.tomorrow)} por dia`,
    }
  }
  const warn = p.leftToday < 0
  const headline =
    p.when === 'today'
      ? warn ? `Passas ${eur(-p.leftToday)} da folga de hoje` : `Ficas com ${eur(p.leftToday)} para hoje`
      : warn ? `A folga de hoje fica passada em ${eur(-p.leftToday)}` : `Hoje ficas com ${eur(p.leftToday)}`
  const detail = p.exceedsMonth
    ? 'Este valor ultrapassa o que resta no mês.'
    : p.when === 'earlier'
      ? `Total de ${weekdayAndDay(date)}: ${eur(p.dayTotal)}`
      : p.tomorrow === null
        ? 'É o último dia do mês.'
        : `A partir de amanhã: ${eur(p.tomorrow)} por dia`
  return { warn, headline, detail }
}

export default function Register({ today, base, entries, expenseCats, onClose, onSaved }: Props) {
  const [mode, setMode] = useState<'expense' | 'income' | 'bill'>('expense')
  const type = mode === 'bill' ? 'expense' : mode // what the money preview below works with
  const [raw, setRaw] = useState('0')
  const [categories, setCategories] = useState({ expense: 'restaurants', income: 'salary' })
  const [date, setDate] = useState(today)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const amount = rawToCents(raw)
  const category = categories[type]
  const days = useMemo(() => recentDays(today, 31), [today])
  const preview = previewRegistration({ type, amount, category, date, today, base, entries })
  const text = impactText(preview, amount, date)
  const bird = preview.bird

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function save() {
    if (amount <= 0 || saving) return
    setSaving(true)
    void playBirdSound(bird) // the call of the bird shown for this movement (none for the hoopoe)
    await addTransaction({ type, amount, date, category, note: note.trim() || undefined })
    onSaved(type)
  }

  const cats = type === 'expense' ? expenseCats : incomeCategories

  return (
    <div className="register" role="dialog" aria-modal="true" aria-label="Registar">
      <div className="register-top">
        <button type="button" className="register-close" aria-label="Fechar" onClick={onClose}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div className="register-tabs">
          {(['expense', 'income', 'bill'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === 'expense' ? 'Despesa' : m === 'income' ? 'Entrada' : 'Conta fixa'}
            </button>
          ))}
        </div>
      </div>

      {mode === 'bill' ? (
        <BillForm
          today={today}
          onSave={async (bill) => {
            await addBill(bill)
            void playBillSound()
            onSaved('bill')
          }}
        />
      ) : (
        <>
      <div className="register-amount">{raw} €</div>

      <div className={`register-impact${bird === 'magpie' ? ' register-impact-over' : ''}`} aria-live="polite">
        <div className="register-flock" role="img" aria-label={birdNames[bird]}>
          {(Object.keys(birdImages) as BirdId[]).map((id) => (
            <img key={id} src={birdImages[id]} alt="" className={id === bird ? 'is-on' : undefined} />
          ))}
        </div>
        <div className="register-impact-text">
          <div className="register-bird-line">{birdNames[bird]}: {birdMeanings[bird]}</div>
          <div className="register-headline">{text.headline}</div>
          <div>{text.detail}</div>
        </div>
      </div>

      <div className="register-section">
        <h2>Categoria</h2>
        <div className="register-cats">
          {cats.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={category === c.id}
              onClick={() => setCategories((s) => ({ ...s, [type]: c.id }))}
            >
              <CategoryIcon id={c.id} size={20} />
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="register-row">
        <select aria-label="Dia" value={date} onChange={(e) => setDate(e.target.value)}>
          {days.map((d) => (
            <option key={d.iso} value={d.iso}>{d.label}</option>
          ))}
        </select>
        <input aria-label="Nota" placeholder="Nota (opcional)" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      <div className="register-spacer" />

      <div className="register-keys">
        {keys.map((k) => (
          <button key={k} type="button" aria-label={k === 'del' ? 'Apagar' : k === ',' ? 'Vírgula' : k} onClick={() => setRaw((r) => pressKey(r, k))}>
            {k === 'del' ? '⌫' : k}
          </button>
        ))}
      </div>

      <button type="button" className="register-save" disabled={amount <= 0 || saving} onClick={save}>
        {type === 'expense' ? 'Guardar despesa' : 'Guardar entrada'}
      </button>
        </>
      )}
    </div>
  )
}
