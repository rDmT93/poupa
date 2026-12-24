import { useEffect, useState } from 'react'
import {
  MAX_PROJECTION_YEARS, extrasIn, filledBirds, isDoneIn, isSkippedIn, projectInvestment, type Deposit, type Goal,
} from '../calc/goals'
import { daysLeftInMonth, monthOf } from '../calc/dates'
import { formatEuros, formatEurosShort, parseEuros } from '../calc/money'
import { goalBirdImages } from '../birds'
import { addExtraDeposit, makeDeposit, skipMonth, undoEntry } from '../data/goals'
import { goalBirdNames, goalKindName, reachText } from '../text/pt'
import './GoalDetail.css'

interface Props {
  goal: Goal
  deposits: Deposit[]
  today: string
  onEdit: () => void
  onClose: () => void
}

/** Everything about one goal: this month's deposits, ad hoc deposits and, for an investment, what it may grow to. */
export default function GoalDetail({ goal, deposits, today, onEdit, onClose }: Props) {
  const month = monthOf(today)
  const investing = goal.type === 'investment'
  const done = isDoneIn(deposits, goal.id, month)
  const skipped = isSkippedIn(deposits, goal.id, month)
  const extras = extrasIn(deposits, goal.id, month)
  const entry = deposits.find((d) => d.goalId === goal.id && d.month === month && (d.kind ?? 'monthly') !== 'extra')

  const [years, setYears] = useState(5)
  const [adding, setAdding] = useState(false)
  const [extraText, setExtraText] = useState('')
  const extra = parseEuros(extraText) ?? 0
  const projection = projectInvestment({ saved: goal.saved, monthly: goal.monthly, ratePct: goal.rate, years })
  const when = reachText(goal, today, deposits)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="goal-detail" role="dialog" aria-modal="true" aria-label={goal.name}>
      <div className="goal-detail-top">
        <button type="button" onClick={onClose}>Fechar</button>
        <button type="button" onClick={onEdit}>Editar</button>
      </div>

      <header>
        <img src={goalBirdImages[goal.bird]} alt={goalBirdNames[goal.bird]} />
        <div>
          <h1>{goal.name}</h1>
          <p><strong>{goalKindName(goal)}</strong></p>
          <p>
            {investing
              ? `${formatEurosShort(goal.saved)} postos até agora`
              : `${formatEurosShort(goal.saved)} de ${formatEurosShort(goal.target)}`}
          </p>
        </div>
      </header>

      {!investing && (
        <div className="goal-detail-birds" role="img" aria-label={`${Math.round((goal.saved / goal.target) * 100)}% guardado`}>
          {Array.from({ length: 10 }, (_, i) => (
            <img key={i} src={goalBirdImages[goal.bird]} alt="" className={i < filledBirds(goal.saved, goal.target) ? undefined : 'is-off'} />
          ))}
        </div>
      )}
      <p className="goal-detail-line">
        {formatEurosShort(goal.monthly)} por mês
        {!investing && ` · ${when === 'Objetivo atingido' ? 'objetivo atingido' : when === 'demora mais de 60 anos' ? when : `chegas lá em ${when}`}`}
        {goal.rate > 0 && ` · rentabilidade prevista de ${String(goal.rate).replace('.', ',')} % ao ano`}
      </p>

      <section>
        <h2>Este mês</h2>
        {done || skipped ? (
          <button type="button" className="goal-detail-done" onClick={() => entry?.id !== undefined && void undoEntry(entry.id)}>
            <span>{done ? `${formatEurosShort(goal.monthly)} guardados` : 'Mensalidade ignorada'}</span>
            <span>Anular</span>
          </button>
        ) : (
          <div className="goal-detail-actions">
            <button type="button" className="is-primary" onClick={() => void makeDeposit(goal.id!, month)}>
              Já guardei {formatEurosShort(goal.monthly)}
            </button>
            <button type="button" onClick={() => void skipMonth(goal.id!, month)}>Ignorar este mês</button>
          </div>
        )}
        {skipped && <p className="goal-detail-note">Os {formatEurosShort(goal.monthly)} deste mês voltam para a tua folga.</p>}

        {extras.map((d) => (
          <button key={d.id} type="button" className="goal-detail-done" onClick={() => void undoEntry(d.id!)}>
            <span>+ {formatEuros(d.amount)} extra</span>
            <span>Anular</span>
          </button>
        ))}

        {!adding ? (
          <button type="button" className="goal-detail-link" onClick={() => setAdding(true)}>Adicionar um valor extra</button>
        ) : (
          <div className="goal-detail-extra">
            <label htmlFor="extra-amount">Quanto queres pôr agora, em euros</label>
            <input id="extra-amount" inputMode="decimal" placeholder="0" value={extraText} onChange={(e) => setExtraText(e.target.value.replace(/[^\d,.]/g, ''))} />
            <p aria-live="polite">
              {extra > 0
                ? `Sai do dinheiro deste mês: a tua folga desce ${formatEuros(Math.round(extra / daysLeftInMonth(today)))} por dia até ao fim do mês.`
                : 'Este valor sai do dinheiro do mês, como a mensalidade.'}
            </p>
            <div className="goal-detail-actions">
              <button
                type="button"
                className="is-primary"
                disabled={extra <= 0}
                onClick={async () => {
                  await addExtraDeposit(goal.id!, month, extra)
                  setExtraText('')
                  setAdding(false)
                }}
              >
                Guardar valor
              </button>
              <button type="button" onClick={() => { setAdding(false); setExtraText('') }}>Cancelar</button>
            </div>
          </div>
        )}
      </section>

      {investing && (
        <section>
          <h2>O que podes vir a ter</h2>
          <label htmlFor="projection-years">
            Daqui a <strong>{years === 1 ? '1 ano' : `${years} anos`}</strong>
          </label>
          <input
            id="projection-years"
            type="range"
            min={0}
            max={MAX_PROJECTION_YEARS}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
          />
          <div className="goal-detail-card" aria-live="polite">
            <span>Podes ter</span>
            <strong>{formatEurosShort(projection.value)}</strong>
            <span>
              Puseste {formatEurosShort(projection.put)}
              {goal.rate > 0 ? `, e a rentabilidade dá ${formatEurosShort(projection.returns)}` : ''}.
            </span>
          </div>
          <p className="goal-detail-note">
            Se a previsão se confirmar. É uma estimativa com juros compostos, sem impostos, comissões nem inflação.
            {goal.rate === 0 && ' Define a rentabilidade prevista em Editar para ver o efeito dos juros.'}
          </p>
        </section>
      )}
    </div>
  )
}
