import { useState } from 'react'
import { MAX_SAVING_MONTHS, goalBirdFor, monthlyNeeded, parsePercent, returnsPart, type Goal, type GoalType } from '../calc/goals'
import { daysInMonth } from '../calc/dates'
import { formatEuros, formatEurosShort, parseEuros } from '../calc/money'
import { monthYearAfter } from '../text/pt'
import './GoalForm.css'

interface Props {
  today: string
  onSave: (goal: Omit<Goal, 'id'>) => void | Promise<void>
}

const clean = (text: string) => text.replace(/[^\d,.]/g, '')
const types: { id: GoalType; label: string }[] = [
  { id: 'saving', label: 'Poupança' },
  { id: 'investment', label: 'Investimento' },
]

export default function GoalForm({ today, onSave }: Props) {
  const [type, setType] = useState<GoalType>('saving')
  const [name, setName] = useState('')
  const [targetText, setTargetText] = useState('')
  const [haveText, setHaveText] = useState('')
  const [monthlyText, setMonthlyText] = useState('')
  const [rateText, setRateText] = useState('')
  const [months, setMonths] = useState(12)
  const [debt, setDebt] = useState(false)
  const [busy, setBusy] = useState(false)

  const investing = type === 'investment'
  const owing = !investing && debt
  const target = parseEuros(targetText) ?? 0
  const have = parseEuros(haveText) ?? 0
  const rate = owing ? 0 : parsePercent(rateText)
  const plan = { target, start: have, ratePct: rate, months }
  const monthly = investing ? (parseEuros(monthlyText) ?? 0) : monthlyNeeded(plan)
  const ready = name.trim() !== '' && (investing ? monthly > 0 : target > 0)
  const perDay = Math.round(monthly / daysInMonth(today))

  async function save() {
    if (!ready || busy) return
    setBusy(true)
    await onSave({
      name: name.trim(),
      type,
      target: investing ? 0 : target,
      saved: have,
      invested: investing ? have : 0,
      monthly,
      rate: owing ? 0 : rate,
      bird: goalBirdFor(type, owing),
      ...(owing ? { debt: true as const } : {}),
    })
    setBusy(false)
  }

  return (
    <div className="goal-form">
      <div className="goal-tabs">
        {types.map((t) => (
          <button key={t.id} type="button" aria-pressed={type === t.id} onClick={() => setType(t.id)}>{t.label}</button>
        ))}
      </div>

      <label htmlFor="goal-name">Nome</label>
      <input id="goal-name" placeholder={investing ? 'Reforma, longo prazo…' : 'Viagem, portátil, obras…'} value={name} onChange={(e) => setName(e.target.value)} />

      {!investing && (
        <label className="goal-check">
          <input type="checkbox" checked={debt} onChange={(e) => setDebt(e.target.checked)} />
          <span>Esta poupança é uma dívida</span>
        </label>
      )}

      {investing ? (
        <div className="goal-pair">
          <div>
            <label htmlFor="goal-monthly">Quanto investes por mês (€)</label>
            <input id="goal-monthly" inputMode="decimal" placeholder="0" value={monthlyText} onChange={(e) => setMonthlyText(clean(e.target.value))} />
          </div>
          <div>
            <label htmlFor="goal-have">Já tens investido (€)</label>
            <input id="goal-have" inputMode="decimal" placeholder="0" value={haveText} onChange={(e) => setHaveText(clean(e.target.value))} />
          </div>
        </div>
      ) : (
        <div className="goal-pair">
          <div>
            <label htmlFor="goal-target">{owing ? 'Quanto deves (€)' : 'Quanto precisas (€)'}</label>
            <input id="goal-target" inputMode="decimal" placeholder="0" value={targetText} onChange={(e) => setTargetText(clean(e.target.value))} />
          </div>
          <div>
            <label htmlFor="goal-have">{owing ? 'Já pagaste (€)' : 'Já tens poupado (€)'}</label>
            <input id="goal-have" inputMode="decimal" placeholder="0" value={haveText} onChange={(e) => setHaveText(clean(e.target.value))} />
          </div>
        </div>
      )}

      {!owing && (
        <>
          <label htmlFor="goal-rate">Rentabilidade anual prevista (%){investing ? '' : ', se houver'}</label>
          <input id="goal-rate" inputMode="decimal" placeholder="0" value={rateText} onChange={(e) => setRateText(clean(e.target.value))} />
        </>
      )}

      {!investing && (
        <div className="goal-slider">
          <div>
            <label htmlFor="goal-time">Até quando</label>
            <span>{monthYearAfter(today, months - 1)}</span>
          </div>
          <input id="goal-time" type="range" min={1} max={MAX_SAVING_MONTHS} value={months} onChange={(e) => setMonths(Number(e.target.value))} />
        </div>
      )}

      <div className="goal-result" aria-live="polite">
        <span>{investing ? 'Por mês' : owing ? 'Precisas de pagar por mês' : 'Precisas de guardar por mês'}</span>
        <strong>{formatEuros(monthly)}</strong>
        <span className="goal-result-note">
          {investing
            ? monthly === 0
              ? 'Escreve quanto investes por mês. Na página do investimento vês o que podes vir a ter.'
              : `Menos ${formatEuros(perDay)} na tua folga diária. Na página do investimento vês o que podes vir a ter.`
            : target === 0
              ? 'Escreve quanto precisas para veres o valor.'
              : monthly === 0
                ? 'Com o que já tens e a rentabilidade, chegas lá sem pôr mais nada. É uma previsão, não uma garantia.'
                : rate > 0
                  ? `Menos ${formatEuros(perDay)} na tua folga diária. Se a previsão se confirmar, ${formatEurosShort(Math.round(returnsPart(plan, monthly) / 100) * 100)} vêm da rentabilidade.`
                  : `Menos ${formatEuros(perDay)} na tua folga diária.`}
        </span>
      </div>

      <button type="button" className="goal-save" disabled={!ready || busy} onClick={save}>Criar objetivo</button>
    </div>
  )
}
