import { useState } from 'react'
import { parsePercent, type Deposit, type Goal } from '../calc/goals'
import { daysInMonth } from '../calc/dates'
import { formatEuros, formatEurosShort, parseEuros, toInputText } from '../calc/money'
import { reachText } from '../text/pt'
import './EditTransaction.css'
import './ConfirmPayment.css'
import './GoalForm.css'

const clean = (text: string) => text.replace(/[^\d,.]/g, '')

interface EditProps {
  goal: Goal
  deposits: Deposit[]
  today: string
  onSave: (changes: Pick<Goal, 'name' | 'target' | 'monthly' | 'rate'> & Partial<Pick<Goal, 'saved' | 'invested'>>) => void | Promise<void>
  onDelete: () => void | Promise<void>
  onClose: () => void
}

export function EditGoal({ goal, deposits, today, onSave, onDelete, onClose }: EditProps) {
  const investing = goal.type === 'investment'
  const [name, setName] = useState(goal.name)
  const [targetText, setTargetText] = useState(toInputText(goal.target))
  const [monthlyText, setMonthlyText] = useState(toInputText(goal.monthly))
  const [haveText, setHaveText] = useState(toInputText(goal.saved))
  const [rateText, setRateText] = useState(goal.rate ? String(goal.rate).replace('.', ',') : '')
  const [monthlySlider, setMonthlySlider] = useState(goal.monthly)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const target = investing ? 0 : (parseEuros(targetText) ?? 0)
  const monthly = investing ? (parseEuros(monthlyText) ?? 0) : monthlySlider
  const rate = parsePercent(rateText)
  const draft = { ...goal, target, rate, monthly }
  const diffPerDay = Math.round((monthly - goal.monthly) / daysInMonth(today))
  const maxMonthly = Math.max(30000, Math.ceil(goal.monthly / 1000) * 1000)
  const ready = investing ? monthly > 0 : target > 0

  return (
    <div className="edit-backdrop" onClick={onClose}>
      <section className="edit-sheet" role="dialog" aria-label="Editar objetivo" onClick={(e) => e.stopPropagation()}>
        <div className="edit-head">
          <h2>Editar objetivo</h2>
          <button type="button" onClick={onClose}>Cancelar</button>
        </div>

        <div className="goal-form">
          <label htmlFor="eg-name">Nome</label>
          <input id="eg-name" value={name} onChange={(e) => setName(e.target.value)} />

          {investing ? (
            <>
              <label htmlFor="eg-monthly-text">Quanto investes por mês (€)</label>
              <input id="eg-monthly-text" inputMode="decimal" value={monthlyText} onChange={(e) => setMonthlyText(clean(e.target.value))} />
              <label htmlFor="eg-have">Já tens investido (€)</label>
              <input id="eg-have" inputMode="decimal" placeholder="0" value={haveText} onChange={(e) => setHaveText(clean(e.target.value))} />
            </>
          ) : (
            <>
              <label htmlFor="eg-target">Quanto queres juntar, em euros</label>
              <input id="eg-target" inputMode="decimal" value={targetText} onChange={(e) => setTargetText(clean(e.target.value))} />
            </>
          )}

          <label htmlFor="eg-rate">Rentabilidade anual prevista (%)</label>
          <input id="eg-rate" inputMode="decimal" placeholder="0" value={rateText} onChange={(e) => setRateText(clean(e.target.value))} />

          {!investing && (
            <div className="goal-slider">
              <div>
                <label htmlFor="eg-monthly">Por mês</label>
                <span>{formatEurosShort(monthlySlider)}</span>
              </div>
              <input id="eg-monthly" type="range" min={1000} max={maxMonthly} step={1000} value={monthlySlider} onChange={(e) => setMonthlySlider(Number(e.target.value))} />
            </div>
          )}

          <div className="paid-effect" aria-live="polite">
            {!investing && target > 0 && (
              <span>
                {reachText(draft, today, deposits) === 'Objetivo atingido'
                  ? 'Objetivo atingido'
                  : `Chegas lá: ${reachText(draft, today, deposits)}`}
              </span>
            )}
            {!investing && rate > 0 && <span>Se a previsão se confirmar.</span>}
            <span>
              {diffPerDay === 0
                ? 'A tua folga diária fica na mesma.'
                : `A tua folga diária ${diffPerDay > 0 ? 'desce' : 'sobe'} ${formatEuros(Math.abs(diffPerDay))}.`}
            </span>
          </div>

          <button
            type="button"
            className="goal-save"
            disabled={!ready}
            onClick={() => {
              const have = parseEuros(haveText) ?? 0
              onSave({
                name: name.trim() || goal.name,
                target: investing ? goal.target : target,
                monthly,
                rate,
                ...(investing ? { saved: have, invested: have } : {}),
              })
            }}
          >
            Guardar
          </button>

          {!confirmDelete ? (
            <button type="button" className="goal-delete" onClick={() => setConfirmDelete(true)}>Apagar objetivo</button>
          ) : (
            <div className="goal-confirm" role="alert">
              <p>Apagar este objetivo apaga também o que já registaste nele. Não dá para anular.</p>
              <button type="button" className="goal-delete" onClick={() => void onDelete()}>Sim, apagar</button>
              <button type="button" className="goal-cancel" onClick={() => setConfirmDelete(false)}>Não apagar</button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
