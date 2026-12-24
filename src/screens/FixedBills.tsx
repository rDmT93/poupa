import { useState } from 'react'
import { dueItems, fixedBillsTotal, type Bill, type DueItem, type Payment } from '../calc/bills'
import { dayOfMonth, monthIndexOf, monthOf } from '../calc/dates'
import { formatEurosShort } from '../calc/money'
import stork from '../birds/stork.svg'
import { playBillSound } from '../audio/bill-sound'
import { addBill, deleteBill, payBill, undoPayment, updateBill } from '../data/bills'
import { monthsLong, weekdayShort } from '../text/pt'
import BillForm from './BillForm'
import ConfirmPayment from './ConfirmPayment'
import './FixedBills.css'

interface Props {
  today: string
  bills: Bill[]
  payments: Payment[]
  adding: boolean
  onAddingChange: (adding: boolean) => void
  notify: (message: string) => void
}

export default function FixedBills({ adding, onAddingChange, today, bills, payments, notify }: Props) {
  const [paying, setPaying] = useState<DueItem | null>(null)
  const [picked, setPicked] = useState<{ bill?: Bill } | null>(null)
  // the + button of the shell asks for a new item through `adding`
  const form = adding ? {} : picked
  const setForm = (next: { bill?: Bill } | null) => {
    setPicked(next)
    if (!next) onAddingChange(false)
  }

  const month = monthOf(today)
  const monthName = monthsLong[monthIndexOf(today)]
  const items = dueItems(bills, payments, today)
  const due = items.filter((i) => !i.payment)
  const paid = items.filter((i) => i.payment)
  const dueTotal = due.reduce((sum, i) => sum + i.forecast, 0)
  const paidTotal = paid.reduce((sum, i) => sum + i.payment!.amount, 0)
  const variableDue = due.some((i) => i.bill.kind === 'variable')

  const pay = (item: DueItem, amount: number) =>
    payBill({ billId: item.bill.id!, month, amount, paidOn: today })

  return (
    <div className="bills">
      <header>
        <img src={stork} alt="" />
        <h1>Contas fixas</h1>
        <p>
          {bills.length === 0
            ? 'Junta as contas que pagas todos os meses. Ficam postos de lado antes de calcular a tua folga.'
            : `Cerca de ${formatEurosShort(fixedBillsTotal(bills, payments, month))} por mês, postos de lado antes de calcular a tua folga.`}
        </p>
      </header>

      {bills.length > 0 && (
        <>
          <section>
            <div className="bills-head">
              <h2>Por pagar</h2>
              <span>{due.length > 0 ? `${variableDue ? 'cerca de ' : ''}${formatEurosShort(dueTotal)}` : ''}</span>
            </div>
            {due.map((item) => (
              <div key={item.bill.id} className="bills-row">
                <div className="bills-day">
                  <strong>{dayOfMonth(item.date)}</strong>
                  <small>{weekdayShort(item.date)}</small>
                </div>
                <button type="button" className="bills-name" onClick={() => setForm({ bill: item.bill })} aria-label={`Editar ${item.bill.name}`}>
                  <span>{item.bill.name}</span>
                  <small>
                    {item.bill.kind === 'variable'
                      ? `cerca de ${formatEurosShort(item.forecast)}, varia`
                      : formatEurosShort(item.forecast)}
                  </small>
                </button>
                <button
                  type="button"
                  className="bills-pay"
                  onClick={() => (item.bill.kind === 'variable' ? setPaying(item) : void pay(item, item.forecast))}
                >
                  Já paguei
                </button>
              </div>
            ))}
            {due.length === 0 && (
              <p className="bills-note">
                {items.length === 0
                  ? `Nenhuma conta cai em ${monthName}.`
                  : `Está tudo pago em ${monthName}.`}
              </p>
            )}
          </section>

          {paid.length > 0 && (
            <section>
              <div className="bills-head">
                <h2>Pagas em {monthName}</h2>
                <span>{formatEurosShort(paidTotal)}</span>
              </div>
              <div className="bills-paid">
                {paid.map((item) => (
                  <div key={item.bill.id}>
                    <span className="bills-paid-day">{dayOfMonth(item.payment!.paidOn)}</span>
                    <span className="bills-paid-name">{item.bill.name}</span>
                    <span className="bills-paid-value">{formatEurosShort(item.payment!.amount)}</span>
                    <button
                      type="button"
                      aria-label={`Anular pagamento de ${item.bill.name}`}
                      onClick={() => void undoPayment(item.payment!.id!)}
                    >
                      Anular
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {bills.length > items.length && (
            <section>
              <div className="bills-head"><h2>Outras contas</h2></div>
              <div className="bills-paid">
                {bills
                  .filter((b) => !items.some((i) => i.bill.id === b.id))
                  .map((b) => (
                    <div key={b.id}>
                      <button type="button" className="bills-other" onClick={() => setForm({ bill: b })}>{b.name}</button>
                      <span className="bills-paid-value">{b.frequency === 'yearly' ? 'Anual' : 'Trimestral'}</span>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </>
      )}

      <button type="button" className="bills-add" onClick={() => setForm({})}>Adicionar conta fixa</button>

      {paying && (
        <ConfirmPayment
          item={paying}
          payments={payments}
          today={today}
          onClose={() => setPaying(null)}
          onConfirm={async (amount) => {
            await pay(paying, amount)
            setPaying(null)
          }}
        />
      )}

      {form && (
        <div className="bills-overlay" role="dialog" aria-modal="true" aria-label={form.bill ? 'Editar conta fixa' : 'Nova conta fixa'}>
          <div className="bills-overlay-top">
            <h2>{form.bill ? 'Editar conta fixa' : 'Nova conta fixa'}</h2>
            <button type="button" onClick={() => setForm(null)}>Cancelar</button>
          </div>
          <BillForm
            today={today}
            initial={form.bill}
            onSave={async (bill) => {
              if (form.bill) await updateBill(form.bill.id!, bill)
              else {
                await addBill(bill)
                void playBillSound()
              }
              setForm(null)
              notify('Conta fixa guardada')
            }}
            onDelete={
              form.bill
                ? async () => {
                    await deleteBill(form.bill!.id!)
                    setForm(null)
                    notify('Conta fixa apagada')
                  }
                : undefined
            }
          />
        </div>
      )}
    </div>
  )
}

