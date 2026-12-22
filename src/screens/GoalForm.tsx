import { useState } from 'react'
import { GOAL_BIRDS, monthlyNeeded, parsePercent, returnsPart, type Goal, type GoalType } from '../calc/goals'
import { daysInMonth } from '../calc/dates'
import { formatEuros, formatEurosShort, parseEuros } from '../calc/money'
import { goalBirdImages } from '../birds'
import { goalBirdNames, monthYearAfter } from '../text/pt'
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
  const [rateText, setRateText] = useState('')
  const [months, setMonths] = useState(6)
  const [years, setYears] = useState(10)
  const [bird, setBird] = useState<Goal['bird']>('bee-eater')
  const [busy, setBusy] = useState(false)

  const investing = type === 'investment'
  const target = parseEuros(targetText) ?? 0
  const start = investing ? (parseEuros(haveText) ?? 0) : 0
  const rate = investing ? parsePercent(rateText) : 0
  const n = investing ? years * 12 : months
  const plan = { target, start, ratePct: rate, months: n }
  const monthly = monthlyNeeded(plan)
  const ready = target > 0 && name.trim() !== ''
  const perDay = Math.round(monthly / daysInMonth(today))

  function pickType(next: GoalType) {
    setType(next)
    setBird(next === 'investment' ? 'eagle' : 'bee-eater')
  }

  async function save() {
    if (!ready || busy) return
    setBusy(true)
    await onSave({
      name: name.trim(),
      type,
      target,
      saved: start,
      invested: start,
      monthly,
      rate,
      bird,
    })
    setBusy(false)
  }

  return (
    <div className="goal-form">
      <div className="goal-tabs">
        {types.map((t) => (
          <button key={t.id} type="button" aria-pressed={type === t.id} onClick={() => pickType(t.id)}>{t.label}</button>
        ))}
      </div>

      <label htmlFor="goal-name">Nome</label>
      <input id="goal-name" placeholder={investing ? 'Reforma, casa, longo prazo…' : 'Viagem, portátil, obras…'} value={name} onChange={(e) => setName(e.target.value)} />

      {investing ? (
        <>
          <div className="goal-pair">
            <div>
              <label htmlFor="goal-target">Onde queres chegar (€)</label>
              <input id="goal-target" inputMode="decimal" placeholder="0" value={targetText} onChange={(e) => setTargetText(clean(e.target.value))} />
            </div>
            <div>
              <label htmlFor="goal-have">Já tens investido (€)</label>
              <input id="goal-have" inputMode="decimal" placeholder="0" value={haveText} onChange={(e) => setHaveText(clean(e.target.value))} />
            </div>
          </div>
          <label htmlFor="goal-rate">Rentabilidade anual prevista (%)</label>
          <input id="goal-rate" inputMode="decimal" placeholder="0" value={rateText} onChange={(e) => setRateText(clean(e.target.value))} />
        </>
      ) : (
        <>
          <label htmlFor="goal-target">Quanto precisas, em euros</label>
          <input id="goal-target" inputMode="decimal" placeholder="0" value={targetText} onChange={(e) => setTargetText(clean(e.target.value))} />
        </>
      )}

      <div className="goal-slider">
        <div>
          <label htmlFor="goal-time">Até quando</label>
          <span>{monthYearAfter(today, n - 1)}</span>
        </div>
        <input
          id="goal-time"
          type="range"
          min={1}
          max={investing ? 40 : 36}
          value={investing ? years : months}
          onChange={(e) => (investing ? setYears(Number(e.target.value)) : setMonths(Number(e.target.value)))}
        />
      </div>

      <div className="goal-birds" role="group" aria-label="Escolhe a ave">
        <span>Escolhe a ave</span>
        <div>
          {GOAL_BIRDS.map((b) => (
            <button key={b} type="button" aria-label={goalBirdNames[b]} aria-pressed={bird === b} onClick={() => setBird(b)}>
              <img src={goalBirdImages[b]} alt="" />
            </button>
          ))}
        </div>
      </div>

      <div className="goal-result" aria-live="polite">
        <span>Precisas de guardar por mês</span>
        <strong>{formatEuros(monthly)}</strong>
        <span className="goal-result-note">
          {target === 0
            ? 'Escreve quanto queres juntar para veres o valor.'
            : !investing
              ? `Menos ${formatEuros(perDay)} na tua folga diária.`
              : monthly === 0
                ? 'Com esta rentabilidade, chegas lá sem pôr mais nada. É uma previsão, não uma garantia.'
                : `Menos ${formatEuros(perDay)} na tua folga diária. Se a previsão se confirmar, ${formatEurosShort(Math.round(returnsPart(plan, monthly) / 100) * 100)} vêm da rentabilidade.`}
        </span>
      </div>

      <button type="button" className="goal-save" disabled={!ready || busy} onClick={save}>Criar objetivo</button>
    </div>
  )
}
