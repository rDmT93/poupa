import { useState } from 'react'
import { doneTotal, filledBirds, goalsReserve, isDoneIn, isSkippedIn, type Deposit, type Goal } from '../calc/goals'
import { monthOf } from '../calc/dates'
import { formatEurosShort } from '../calc/money'
import { goalBirdImages } from '../birds'
import { playGoalSound } from '../audio/goal-sound'
import { addGoal, deleteGoal, makeDeposit, skipMonth, undoEntry, updateGoal } from '../data/goals'
import { goalBirdNames, goalKindName, reachText } from '../text/pt'
import GoalDetail from './GoalDetail'
import GoalForm from './GoalForm'
import { EditGoal } from './GoalSheets'
import './Goals.css'

interface Props {
  creating: boolean
  onCreatingChange: (creating: boolean) => void
  today: string
  goals: Goal[]
  deposits: Deposit[]
  notify: (message: string) => void
}

export default function Goals({ creating, onCreatingChange: setCreating, today, goals, deposits, notify }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [detailId, setDetailId] = useState<number | null>(null)

  const month = monthOf(today)
  const total = goalsReserve(goals, deposits, month)
  const done = doneTotal(goals, deposits, month)
  const editing = goals.find((g) => g.id === editingId) ?? null
  const detail = goals.find((g) => g.id === detailId) ?? null

  return (
    <div className="goals">
      <header>
        <img src={goalBirdImages['bee-eater']} alt="" />
        <h1>Objetivos</h1>
        <p>
          {goals.length === 0
            ? 'Cria um objetivo e o valor mensal fica posto de lado antes de calcular a tua folga.'
            : `Este mês guardaste ${formatEurosShort(done)} de ${formatEurosShort(total)}.`}
        </p>
      </header>

      {goals.map((g) => {
        const isDone = isDoneIn(deposits, g.id, month)
        const isSkipped = isSkippedIn(deposits, g.id, month)
        const investing = g.type === 'investment'
        const filled = filledBirds(g.saved, g.target)
        const when = reachText(g, today, deposits)
        const entry = deposits.find((d) => d.goalId === g.id && d.month === month && (d.kind ?? 'monthly') !== 'extra')
        return (
          <section key={g.id} className="goal-card">
            <button type="button" className="goal-card-main" aria-label={`Ver ${g.name}`} onClick={() => setDetailId(g.id!)}>
              <span className="goal-card-head">
                <span className="goal-card-name">
                  {investing && <img src={goalBirdImages[g.bird]} alt="" />}
                  <h2>{g.name}</h2>
                </span>
                <span>{investing ? `${formatEurosShort(g.saved)} postos` : `${formatEurosShort(g.saved)} de ${formatEurosShort(g.target)}`}</span>
              </span>
              {!investing && (
                <span className="goal-birds-row" role="img" aria-label={`${goalBirdNames[g.bird]}: ${Math.round((g.saved / g.target) * 100)}% guardado`}>
                  {Array.from({ length: 10 }, (_, i) => (
                    <img key={i} src={goalBirdImages[g.bird]} alt="" className={i < filled ? undefined : 'is-off'} />
                  ))}
                </span>
              )}
              <span className="goal-card-line">
                <strong>{goalKindName(g)}</strong> · {formatEurosShort(g.monthly)} por mês
                {!investing && `, ${when === 'Objetivo atingido' || when === 'demora mais de 60 anos' ? when.toLowerCase() : when}`}
                {g.rate > 0 ? ', se a previsão se confirmar' : ''}
              </span>
              <span className="goal-card-more">Ver detalhe</span>
            </button>
            <div className="goal-card-actions">
              {isDone || isSkipped ? (
                <button
                  type="button"
                  className="goal-done"
                  aria-label={`Anular ${isDone ? `os ${formatEurosShort(g.monthly)} guardados` : 'a mensalidade ignorada'} em ${g.name}`}
                  onClick={() => entry?.id !== undefined && void undoEntry(entry.id)}
                >
                  <span>{isDone ? `${formatEurosShort(g.monthly)} guardados` : 'Mês ignorado'}</span>
                  <span>Anular</span>
                </button>
              ) : (
                <>
                  <button type="button" className="goal-pending" onClick={() => void makeDeposit(g.id!, month)}>
                    {g.debt ? 'Já paguei' : 'Já guardei'} {formatEurosShort(g.monthly)}
                  </button>
                  <button type="button" className="goal-update" onClick={() => void skipMonth(g.id!, month)}>Ignorar este mês</button>
                </>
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
              void playGoalSound(goal.bird)
              await addGoal(goal)
              setCreating(false)
              notify('Objetivo criado')
            }}
          />
        </div>
      )}

      {detail && !editing && (
        <GoalDetail goal={detail} deposits={deposits} today={today} onClose={() => setDetailId(null)} onEdit={() => setEditingId(detail.id!)} />
      )}

      {editing && (
        <EditGoal
          goal={editing}
          deposits={deposits}
          today={today}
          onClose={() => setEditingId(null)}
          onSave={async (changes) => {
            await updateGoal(editing.id!, changes)
            setEditingId(null)
          }}
          onDelete={async () => {
            await deleteGoal(editing.id!)
            setEditingId(null)
            setDetailId(null)
            notify('Objetivo apagado')
          }}
        />
      )}
    </div>
  )
}
