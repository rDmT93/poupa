import { useState } from 'react'
import { history, nextForecast, paymentEffectPerDay, type DueItem, type Payment } from '../calc/bills'
import { daysLeftInMonth, monthOf } from '../calc/dates'
import { formatEuros, formatEurosShort, parseEuros } from '../calc/money'
import { monthOfYearMonth } from '../text/pt'
import './ConfirmPayment.css'
import './EditTransaction.css'

interface Props {
  item: DueItem
  payments: Payment[]
  today: string
  onConfirm: (amount: number) => void
  onClose: () => void
}

/** Sheet to confirm what a variable bill really cost. */
export default function ConfirmPayment({ item, payments, today, onConfirm, onClose }: Props) {
  const { bill, forecast } = item
  const [text, setText] = useState(formatEuros(forecast).replace(/[.€\s]|\u00a0/g, ''))
  const paid = parseEuros(text) ?? 0
  const month = monthOf(today)

  const last = history(bill, payments, month).slice(-3)
  const difference = paid - forecast
  const perDay = paymentEffectPerDay(forecast, paid, daysLeftInMonth(today))

  return (
    <div className="edit-backdrop" onClick={onClose}>
      <section className="edit-sheet" role="dialog" aria-label="Confirmar valor pago" onClick={(e) => e.stopPropagation()}>
        <div className="edit-head">
          <h2>{bill.name}</h2>
          <button type="button" onClick={onClose}>Cancelar</button>
        </div>

        <label htmlFor="paid-amount">Quanto pagaste?</label>
        <div className="paid-field">
          <input id="paid-amount" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value.replace(/[^\d,.]/g, ''))} />
          <span>€</span>
        </div>

        {last.length > 0 && (
          <div className="paid-history">
            {last.map((h, i) => (
              <div key={i}>
                <small>{h.month ? monthOfYearMonth(h.month) : 'Fatura anterior'}</small>
                <strong>{formatEurosShort(h.amount)}</strong>
              </div>
            ))}
          </div>
        )}

        <div className="paid-effect" aria-live="polite">
          <span>
            {difference === 0
              ? `Igual à previsão de ${formatEurosShort(forecast)}`
              : `${formatEurosShort(Math.abs(difference))} ${difference > 0 ? 'acima' : 'abaixo'} da previsão de ${formatEurosShort(forecast)}`}
          </span>
          <span>
            {difference === 0 || perDay === null
              ? difference === 0 ? 'A tua folga fica na mesma.' : 'É o último dia do mês.'
              : `A tua folga ${difference > 0 ? 'desce' : 'sobe'} ${formatEuros(Math.abs(perDay))} por dia até ao fim do mês.`}
          </span>
          {paid > 0 && <span>Próxima previsão: {formatEurosShort(nextForecast(bill, payments, month, paid))}</span>}
        </div>

        <button type="button" className="edit-save" disabled={paid <= 0} onClick={() => paid > 0 && onConfirm(paid)}>
          Confirmar pagamento
        </button>
      </section>
    </div>
  )
}
