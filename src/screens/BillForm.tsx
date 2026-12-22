import { useState } from 'react'
import { formReserve, type Bill, type BillFrequency, type BillKind } from '../calc/bills'
import { daysInMonth } from '../calc/dates'
import { formatEuros, parseEuros } from '../calc/money'
import { frequencyLabels, monthNameCapitalised } from '../text/pt'
import './BillForm.css'

interface Props {
  today: string
  initial?: Bill
  saveLabel?: string
  onSave: (bill: Omit<Bill, 'id'>) => void | Promise<void>
  onDelete?: () => void | Promise<void>
}

/** Keeps only what can be part of an amount while typing. */
const cleanAmount = (text: string) => text.replace(/[^\d,.]/g, '')
const toText = (cents: number) => formatEuros(cents).replace(/[.€\s]|\u00a0/g, '')

const kinds: { id: BillKind; label: string }[] = [
  { id: 'fixed', label: 'Sempre igual' },
  { id: 'variable', label: 'Variável' },
]
const frequencies = Object.keys(frequencyLabels) as BillFrequency[]

export default function BillForm({ today, initial, saveLabel = 'Guardar conta', onSave, onDelete }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [kind, setKind] = useState<BillKind>(initial?.kind ?? 'fixed')
  const [amountText, setAmountText] = useState(initial && initial.kind === 'fixed' ? toText(initial.amount) : '')
  const [invoiceTexts, setInvoiceTexts] = useState<string[]>(() => {
    const given = (initial?.invoices ?? []).map(toText)
    return [...given, '', '', ''].slice(0, Math.max(3, given.length))
  })
  const [frequency, setFrequency] = useState<BillFrequency>(initial?.frequency ?? 'monthly')
  const [day, setDay] = useState(initial?.day ?? 1)
  const [month, setMonth] = useState(initial?.month ?? Number(today.slice(5, 7)) - 1)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)

  const amount = parseEuros(amountText) ?? 0
  const invoices = invoiceTexts.map((t) => parseEuros(t) ?? 0).filter((v) => v > 0)
  const reserve = formReserve({ kind, amount, invoices, frequency })
  const ready = name.trim() !== '' && reserve > 0

  async function save() {
    if (!ready || busy) return
    setBusy(true)
    await onSave({
      name: name.trim(),
      kind,
      amount: kind === 'fixed' ? amount : 0,
      invoices: kind === 'variable' ? invoices : [],
      frequency,
      day,
      month,
    })
    setBusy(false)
  }

  return (
    <div className="bill-form">
      <label htmlFor="bill-name">Nome</label>
      <input id="bill-name" placeholder="Renda, água, internet…" value={name} onChange={(e) => setName(e.target.value)} />

      <span className="bill-label">O valor é</span>
      <div className="bill-tabs">
        {kinds.map((k) => (
          <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>
        ))}
      </div>

      {kind === 'fixed' ? (
        <>
          <label htmlFor="bill-amount">Valor em euros</label>
          <input id="bill-amount" inputMode="decimal" placeholder="0" value={amountText} onChange={(e) => setAmountText(cleanAmount(e.target.value))} />
        </>
      ) : (
        <>
          <span className="bill-label">Últimas faturas que te lembras, em euros</span>
          <div className="bill-invoices">
            {invoiceTexts.map((text, i) => (
              <input
                key={i}
                aria-label={`Fatura ${i + 1}`}
                inputMode="decimal"
                placeholder="0"
                value={text}
                onChange={(e) => setInvoiceTexts((list) => list.map((t, j) => (j === i ? cleanAmount(e.target.value) : t)))}
              />
            ))}
          </div>
        </>
      )}

      <span className="bill-label">Paga-se</span>
      <div className="bill-tabs bill-tabs-3">
        {frequencies.map((f) => (
          <button key={f} type="button" aria-pressed={frequency === f} onClick={() => setFrequency(f)}>{frequencyLabels[f]}</button>
        ))}
      </div>

      <div className={frequency === 'monthly' ? '' : 'bill-pair'}>
        <div>
          <label htmlFor="bill-day">Dia do mês</label>
          <select id="bill-day" value={day} onChange={(e) => setDay(Number(e.target.value))}>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        {frequency !== 'monthly' && (
          <div>
            <label htmlFor="bill-month">{frequency === 'yearly' ? 'Mês em que pagas' : 'Um dos meses em que pagas'}</label>
            <select id="bill-month" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i}>{monthNameCapitalised(i)}</option>)}
            </select>
          </div>
        )}
      </div>

      <div className="bill-result" aria-live="polite">
        <span>{kind === 'variable' ? 'Previsão por mês, pela média' : 'Pomos de lado por mês'}</span>
        <strong>{formatEuros(reserve)}</strong>
        <span className="bill-result-note">
          {reserve === 0
            ? 'Preenche o valor para veres o efeito na folga'
            : `Menos ${formatEuros(Math.round(reserve / daysInMonth(today)))} na tua folga diária`}
        </span>
      </div>

      <button type="button" className="bill-save" disabled={!ready || busy} onClick={save}>{saveLabel}</button>

      {onDelete && !confirmDelete && (
        <button type="button" className="bill-delete" onClick={() => setConfirmDelete(true)}>Apagar conta</button>
      )}
      {onDelete && confirmDelete && (
        <div className="bill-confirm" role="alert">
          <p>Apagar esta conta apaga também os pagamentos já registados. Não dá para anular.</p>
          <button type="button" className="bill-delete" onClick={() => void onDelete()}>Sim, apagar</button>
          <button type="button" className="bill-cancel" onClick={() => setConfirmDelete(false)}>Não apagar</button>
        </div>
      )}
    </div>
  )
}
