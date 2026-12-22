import { useState } from 'react'
import { daysLeftInMonth, todayISO } from '../calc/dates'
import { todayAllowance } from '../calc/allowance'
import { formatEuros, parseEuros } from '../calc/money'
import './Start.css'

interface Props {
  onStart: (income: number, startDate: string) => void
}

export default function Start({ onStart }: Props) {
  const [text, setText] = useState('')
  const startDate = todayISO()
  const income = parseEuros(text)
  const allowance = income === null ? null : todayAllowance(income, 0, daysLeftInMonth(startDate))

  return (
    <div className="start">
      <header>
        <span className="start-brand">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="38" height="38" />
          Poupa
        </span>
        <h1>Diz quanto recebes e ficas a saber quanto podes gastar por dia</h1>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (income !== null && income > 0) onStart(income, startDate)
        }}
      >
        <label htmlFor="income">Quanto recebes por mês</label>
        <div className="start-field">
          <input
            id="income"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <span>€</span>
        </div>

        <div className="start-result" aria-live="polite">
          <span>Folga por dia, até ao fim do mês</span>
          <strong>{allowance === null ? '—' : formatEuros(allowance)}</strong>
        </div>

        <button type="submit" disabled={income === null || income <= 0}>
          Começar com esta folga
        </button>
      </form>
    </div>
  )
}
