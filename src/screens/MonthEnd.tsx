import { useState } from 'react'
import type { MonthBase } from '../calc/budget'
import type { Goal } from '../calc/goals'
import { monthIndexOf } from '../calc/dates'
import { carryFor, shiftMonth, startingAllowance, type MonthClosing, type MonthSummary } from '../calc/monthEnd'
import { formatEuros, formatEurosShort } from '../calc/money'
import { birdImages, goalBirdImages } from '../birds'
import { monthsLong, monthNameCapitalised } from '../text/pt'
import './MonthEnd.css'

interface Props {
  month: string // the month that ended, YYYY-MM
  summary: MonthSummary
  goals: Goal[]
  /** the next month's base before anything carried over */
  nextBase: MonthBase
  onConfirm: (closing: MonthClosing) => void | Promise<void>
}

const dayBirds = [
  { id: 'hoopoe', name: 'Poupa', note: 'sem gastos' },
  { id: 'sparrow', name: 'Pardal', note: 'gastos pequenos' },
  { id: 'kingfisher', name: 'Guarda-rios', note: 'dentro da folga' },
  { id: 'magpie', name: 'Pega-rabuda', note: 'acima da folga' },
] as const

const headerBird = { left: 'hoopoe', right: 'kingfisher', over: 'magpie' } as const
const symbols = { left: '+', right: '=', over: '−' } as const

export default function MonthEnd({ month, summary, goals, nextBase, onConfirm }: Props) {
  const [choice, setChoice] = useState<'carry' | number>('carry') // 'carry' or a goal id
  const [busy, setBusy] = useState(false)

  const { result, delta, money, spent } = summary
  const next = shiftMonth(month, 1)
  const monthName = monthsLong[monthIndexOf(`${month}-01`)]
  const nextName = monthsLong[monthIndexOf(`${next}-01`)]
  const intoGoal = result === 'left' && choice !== 'carry'
  const carry = carryFor(delta, intoGoal)
  const allowanceWith = startingAllowance({ ...nextBase, carriedOver: carry }, next)
  const allowanceWithout = startingAllowance(nextBase, next)

  const scale = Math.max(money, spent, 1)
  const title = result === 'left' ? `Sobraram ${formatEurosShort(delta)}` : result === 'right' ? 'Contas certas' : `Passaste ${formatEurosShort(-delta)}`

  async function confirm() {
    if (busy) return
    setBusy(true)
    await onConfirm({ month, delta, carry, ...(intoGoal ? { goalId: choice as number } : {}) })
    setBusy(false)
  }

  return (
    <div className={`monthend monthend-${result}`} role="dialog" aria-modal="true" aria-label={`${monthNameCapitalised(monthIndexOf(`${month}-01`))} acabou`}>
      <div className="monthend-head">
        <h1>
          <span>{monthNameCapitalised(monthIndexOf(`${month}-01`))} acabou</span>
          <span>{title}</span>
        </h1>
        <div className="monthend-bird">
          <img src={birdImages[headerBird[result]]} alt={result === 'left' ? 'Poupa' : result === 'right' ? 'Guarda-rios' : 'Pega-rabuda'} />
          <span aria-hidden="true">{symbols[result]}</span>
        </div>
      </div>

      <div className="monthend-body">
        <div className="monthend-bar" role="img" aria-label={`Gastaste ${formatEuros(spent)} de ${formatEuros(money)}`}>
          <div className="monthend-track">
            <span style={{ width: `${(spent / scale) * 100}%` }} />
            <i style={{ left: `${(money / scale) * 100}%` }} />
          </div>
          <div className="monthend-bar-text">
            <span>Gastaste {formatEurosShort(spent)}</span>
            <span>limite {formatEurosShort(money)}</span>
          </div>
        </div>

        <div className="monthend-days">
          {dayBirds.map((b) => (
            <div key={b.id}>
              <img src={birdImages[b.id]} alt={b.name} />
              <strong>{summary.days[b.id] === 1 ? '1 dia' : `${summary.days[b.id]} dias`}</strong>
              <span>{b.note}</span>
            </div>
          ))}
        </div>

        {result === 'left' && (
          <section>
            <h2>O que fazes com eles?</h2>
            <button type="button" className="monthend-option" aria-pressed={choice === 'carry'} onClick={() => setChoice('carry')}>
              <img src={birdImages.hoopoe} alt="" />
              <span>
                <strong>Passar para {nextName}</strong>
                <small>A folga diária sobe para {formatEuros(startingAllowance({ ...nextBase, carriedOver: delta }, next))}</small>
              </span>
            </button>
            {goals.map((g) => (
              <button key={g.id} type="button" className="monthend-option" aria-pressed={choice === g.id} onClick={() => setChoice(g.id!)}>
                <img src={goalBirdImages[g.bird]} alt="" />
                <span>
                  <strong>{g.name}</strong>
                  <small>
                    Fica com {formatEurosShort(g.saved + delta)}
                    {g.type === 'saving' ? ` de ${formatEurosShort(g.target)}` : ''}
                  </small>
                </span>
              </button>
            ))}
          </section>
        )}

        {result === 'right' && (
          <section>
            <h2>A diferença foi de menos de 1 €</h2>
            <p>
              {delta === 0
                ? `Acertaste ao cêntimo. Não passa nada para ${nextName}.`
                : delta > 0
                  ? `Acertaste quase ao cêntimo. Os ${formatEuros(delta)} que sobraram passam sozinhos para ${nextName}.`
                  : `Acertaste quase ao cêntimo. Os ${formatEuros(-delta)} a mais descontam-se sozinhos em ${nextName}.`}
            </p>
            <div className="monthend-card">
              <span>A tua folga em {nextName}</span>
              <strong>{formatEuros(allowanceWith)}</strong>
              <span>por dia, quase sem diferença</span>
            </div>
          </section>
        )}

        {result === 'over' && (
          <section>
            <h2>Descontamos em {nextName}</h2>
            <p>
              Os {formatEurosShort(-delta)} saem do que tens para gastar no mês que vem. Os teus objetivos e as contas
              fixas ficam iguais.
            </p>
            <div className="monthend-table">
              <div><span>Para gastar em {nextName}</span><span>{formatEurosShort(startingMoney(nextBase))}</span></div>
              <div><span>Gastos a mais em {monthName}</span><span>−{formatEurosShort(-delta)}</span></div>
              <div><strong>Ficas com</strong><strong>{formatEurosShort(startingMoney(nextBase) + delta)}</strong></div>
            </div>
            <div className="monthend-card monthend-card-bird">
              <div>
                <span>A tua folga em {nextName}</span>
                <strong>{formatEuros(allowanceWith)}</strong>
                <span>por dia, em vez de {formatEuros(allowanceWithout)}</span>
              </div>
              <img src={birdImages.kingfisher} alt="" />
            </div>
          </section>
        )}

        <button type="button" className="monthend-go" disabled={busy} onClick={confirm}>Começar {nextName}</button>
      </div>
    </div>
  )
}

const startingMoney = (base: MonthBase) => base.income - base.fixedBills - base.goals + (base.carriedOver ?? 0)
