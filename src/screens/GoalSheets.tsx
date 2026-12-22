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
  onSave: (changes: Pick<Goal, 'name' | 'target' | 'monthly' | 'rate'>) => void | Promise<void>
  onDelete: () => void | Promise<void>
  onClose: () => void
}

export function EditGoal({ goal, deposits, today, onSave, onDelete, onClose }: EditProps) {
  const [name, setName] = useState(goal.name)
  const [targetText, setTargetText] = useState(toInputText(goal.target))
  const [rateText, setRateText] = useState(goal.rate ? String(goal.rate).replace('.', ',') : '')
  const [monthly, setMonthly] = useState(goal.monthly)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const target = parseEuros(targetText) ?? 0
  const rate = goal.type === 'investment' ? parsePercent(rateText) : 0
  const draft = { ...goal, target, rate, monthly }
  const diffPerDay = Math.round((monthly - goal.monthly) / daysInMonth(today))
  const maxMonthly = Math.max(30000, Math.ceil(goal.monthly / 1000) * 1000)
  const when = reachText(draft, today, deposits)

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

          <label htmlFor="eg-target">Quanto queres juntar, em euros</label>
          <input id="eg-target" inputMode="decimal" value={targetText} onChange={(e) => setTargetText(clean(e.target.value))} />

          {goal.type === 'investment' && (
            <>
              <label htmlFor="eg-rate">Rentabilidade anual prevista (%)</label>
              <input id="eg-rate" inputMode="decimal" value={rateText} onChange={(e) => setRateText(clean(e.target.value))} />
            </>
          )}

          <div className="goal-slider">
            <div>
              <label htmlFor="eg-monthly">Por mês</label>
              <span>{formatEurosShort(monthly)}</span>
            </div>
            <input id="eg-monthly" type="range" min={1000} max={maxMonthly} step={1000} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} />
          </div>

          <div className="paid-effect" aria-live="polite">
            <span>{target <= 0 ? 'Escreve quanto queres juntar' : when === 'Objetivo atingido' ? when : `Chegas lá: ${when}`}</span>
            {goal.type === 'investment' && <span>Se a previsão se confirmar.</span>}
            <span>
              {diffPerDay === 0
                ? 'A tua folga diária fica na mesma.'
                : `A tua folga diária ${diffPerDay > 0 ? 'desce' : 'sobe'} ${formatEuros(Math.abs(diffPerDay))}.`}
            </span>
          </div>

          <button
            type="button"
            className="goal-save"
            disabled={target <= 0}
            onClick={() => onSave({ name: name.trim() || goal.name, target, monthly, rate })}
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

interface UpdateProps {
  goal: Goal
  deposits: Deposit[]
  today: string
  onSave: (value: number) => void | Promise<void>
  onClose: () => void
}

export function UpdateValue({ goal, deposits, today, onSave, onClose }: UpdateProps) {
  const [text, setText] = useState(toInputText(goal.saved))
  const value = parseEuros(text) ?? 0
  const diff = value - goal.invested
  const reaches = reachText({ ...goal, saved: value }, today, deposits)

  return (
    <div className="edit-backdrop" onClick={onClose}>
      <section className="edit-sheet" role="dialog" aria-label="Atualizar valor" onClick={(e) => e.stopPropagation()}>
        <div className="edit-head">
          <h2>Atualizar valor</h2>
          <button type="button" onClick={onClose}>Cancelar</button>
        </div>
        <label htmlFor="uv">Quanto vale hoje o teu investimento?</label>
        <div className="paid-field">
          <input id="uv" inputMode="decimal" value={text} onChange={(e) => setText(clean(e.target.value))} />
          <span>€</span>
        </div>
        <div className="paid-effect" aria-live="polite">
          <span>
            {diff === 0
              ? 'Vale o mesmo que lá puseste'
              : `${diff > 0 ? 'Ganhou' : 'Perdeu'} ${formatEurosShort(Math.abs(diff))} até agora`}
          </span>
          <span>
            Puseste {formatEurosShort(goal.invested)} e vale {formatEurosShort(value)}.{' '}
            {reaches === 'Objetivo atingido' ? reaches + '.' : `Com este valor, chegas lá: ${reaches}.`}
          </span>
          <span>Se a previsão se confirmar.</span>
        </div>
        <button type="button" className="edit-save" disabled={value <= 0} onClick={() => onSave(value)}>Guardar valor</button>
      </section>
    </div>
  )
}

