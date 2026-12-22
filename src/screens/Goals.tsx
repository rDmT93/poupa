import { useState } from 'react'
import { doneTotal, filledBirds, isDoneIn, type Deposit, type Goal } from '../calc/goals'
import { monthOf } from '../calc/dates'
import { formatEurosShort } from '../calc/money'
import { goalBirdImages } from '../birds'
import { addGoal, deleteGoal, makeDeposit, undoDeposit, updateGoal } from '../data/goals'
import { goalBirdNames, reachText } from '../text/pt'
import GoalForm from './GoalForm'
import { EditGoal, UpdateValue } from './GoalSheets'
import './Goals.css'

interface Props {
  today: string
  goals: Goal[]
  deposits: Deposit[]
  notify: (message: string) => void
}

export default function Goals({ today, goals, deposits, notify }: Props) {
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Goal | null>(null)
  const [updating, setUpdating] = useState<Goal | null>(null)

  const month = monthOf(today)
  const total = goals.reduce((sum, g) => sum + g.monthly, 0)
  const done = doneTotal(goals, deposits, month)

  return (
    <div className="goals">
      <header>
        <h1>Objetivos</h1>
        <p>
          {goals.length === 0
            ? 'Cria um objetivo e o valor mensal fica posto de lado antes de calcular a tua folga.'
            : `Este mês guardaste ${formatEurosShort(done)} de ${formatEurosShort(total)}.`}
        </p>
      </header>

      {goals.map((g) => {
        const isDone = isDoneIn(deposits, g.id, month)
        const filled = filledBirds(g.saved, g.target)
        const when = reachText(g, today, deposits)
        return (
          <section key={g.id} className="goal-card">
            <div className="goal-card-head">
              <h2>{g.name}</h2>
              <span>{formatEurosShort(g.saved)} de {formatEurosShort(g.target)}</span>
            </div>
            <div className="goal-birds-row" role="img" aria-label={`${goalBirdNames[g.bird]}: ${Math.round((g.saved / g.target) * 100)}% guardado`}>
              {Array.from({ length: 10 }, (_, i) => (
                <img key={i} src={goalBirdImages[g.bird]} alt="" className={i < filled ? undefined : 'is-off'} />
              ))}
            </div>
            <div className="goal-card-line">
              <span>
                {formatEurosShort(g.monthly)} por mês, {when === 'Objetivo atingido' || when === 'demora mais de 60 anos' ? when.toLowerCase() : when}
                {g.type === 'investment' && when !== 'Objetivo atingido' ? ', se a previsão se confirmar' : ''}
              </span>
              <button type="button" aria-label={`Editar ${g.name}`} onClick={() => setEditing(g)}>Editar</button>
            </div>
            <div className="goal-card-actions">
              {isDone ? (
                <button type="button" className="goal-done" aria-label={`Anular os ${formatEurosShort(g.monthly)} guardados em ${g.name}`} onClick={() => void undoDeposit(g.id!, month)}>
                  <span>{formatEurosShort(g.monthly)} guardados</span>
                  <span>Anular</span>
                </button>
              ) : (
                <button type="button" className="goal-pending" onClick={() => void makeDeposit(g.id!, month)}>
                  Já guardei {formatEurosShort(g.monthly)}
                </button>
              )}
              {g.type === 'investment' && (
                <button type="button" className="goal-update" onClick={() => setUpdating(g)}>Atualizar valor</button>
              )}
            </div>
          </section>
        )
      })}

      <button type="button" className="goals-add" onClick={() => setCreating(true)}>Criar objetivo</button>

      {creating && (
        <div className="goals-overlay" role="dialog" aria-modal="true" aria-label="Novo objetivo">
          <div className="goals-overlay-top">
            <h2>Novo objetivo</h2>
            <button type="button" onClick={() => setCreating(false)}>Cancelar</button>
          </div>
          <GoalForm
            today={today}
            onSave={async (goal) => {
              await addGoal(goal)
              setCreating(false)
              notify('Objetivo criado')
            }}
          />
        </div>
      )}

      {editing && (
        <EditGoal
          goal={editing}
          deposits={deposits}
          today={today}
          onClose={() => setEditing(null)}
          onSave={async (changes) => {
            await updateGoal(editing.id!, changes)
            setEditing(null)
          }}
          onDelete={async () => {
            await deleteGoal(editing.id!)
            setEditing(null)
            notify('Objetivo apagado')
          }}
        />
      )}

      {updating && (
        <UpdateValue
          goal={updating}
          deposits={deposits}
          today={today}
          onClose={() => setUpdating(null)}
          onSave={async (value) => {
            await updateGoal(updating.id!, { saved: value })
            setUpdating(null)
          }}
        />
      )}
    </div>
  )
}
