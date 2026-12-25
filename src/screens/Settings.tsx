import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { backupFileName, parseBackup, type Backup } from '../calc/backup'
import { formatEuros, parseEuros } from '../calc/money'
import { createBackup, markBackupDone, readLastBackup, resetAllData, restoreBackup } from '../data/backup'
import { db } from '../data/db'
import { readSound, saveSound } from '../data/settings'
import { getSimulation, setSimulationEnabled, subscribeSimulation } from '../data/simulation'
import { backupErrors, fullDay } from '../text/pt'
import Credits from './Credits'
import Intro from './Intro'
import './Settings.css'

interface Props {
  today: string
  income: number
  onSaveIncome: (income: number) => Promise<void>
  onRestored: () => Promise<void>
  onReset: () => void
  onClose: () => void
  notify: (message: string) => void
}

/** "3 movimentos e 2 contas fixas" */
function countText(transactions: number, bills: number, goals: number, budgets: number): string {
  const tx = transactions === 1 ? '1 movimento' : `${transactions} movimentos`
  const b = bills === 1 ? '1 conta fixa' : `${bills} contas fixas`
  const g = goals === 1 ? '1 objetivo' : `${goals} objetivos`
  const o = budgets === 1 ? '1 orçamento' : `${budgets} orçamentos`
  return `${tx}, ${b}, ${g} e ${o}`
}

function download(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export default function Settings({ today, income, onSaveIncome, onRestored, onReset, onClose, notify }: Props) {
  const [incomeText, setIncomeText] = useState(formatEuros(income).replace(/[.€\s]|\u00a0/g, ''))
  const [lastBackup, setLastBackup] = useState<string | null>(null)
  const [incoming, setIncoming] = useState<Backup | null>(null) // a valid file waiting for confirmation
  const [problem, setProblem] = useState<string | null>(null)
  const [current, setCurrent] = useState({ transactions: 0, bills: 0, goals: 0, budgets: 0 })
  const [confirmReset, setConfirmReset] = useState(false)
  const [sound, setSound] = useState(true)
  const [creditsOpen, setCreditsOpen] = useState(false)
  const [introOpen, setIntroOpen] = useState(false)
  const simulation = useSyncExternalStore(subscribeSimulation, getSimulation)
  const fileInput = useRef<HTMLInputElement>(null)

  const newIncome = parseEuros(incomeText)

  useEffect(() => {
    readLastBackup().then(setLastBackup)
    readSound().then(setSound)
    Promise.all([db.transactions.count(), db.bills.count(), db.goals.count(), db.budgets.count()]).then(([transactions, bills, goals, budgets]) => setCurrent({ transactions, bills, goals, budgets }))
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !creditsOpen && !introOpen && onClose() // Esc closes the credits first
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, creditsOpen, introOpen])

  async function exportBackup() {
    const backup = await createBackup()
    download(backupFileName(today), JSON.stringify(backup, null, 2))
    await markBackupDone(today)
    setLastBackup(today)
    notify('Cópia guardada')
  }

  async function chooseFile(file: File | undefined) {
    setProblem(null)
    setIncoming(null)
    if (!file) return
    const result = parseBackup(await file.text())
    if (result.ok) setIncoming(result.backup)
    else setProblem(backupErrors[result.error])
    if (fileInput.current) fileInput.current.value = '' // allow choosing the same file again
  }

  async function confirmRestore() {
    if (!incoming) return
    await restoreBackup(incoming)
    await onRestored()
    notify('Cópia reposta')
    onClose()
  }

  async function reset() {
    await resetAllData()
    onReset()
  }

  return (
    <div className="settings" role="dialog" aria-modal="true" aria-label="Definições">
      <div className="settings-top">
        <h1>Definições</h1>
        <button type="button" onClick={onClose}>Fechar</button>
      </div>

      <section>
        <h2>Rendimento</h2>
        <label htmlFor="settings-income">Quanto recebes por mês</label>
        <div className="settings-field">
          <input id="settings-income" inputMode="decimal" value={incomeText} onChange={(e) => setIncomeText(e.target.value)} />
          <span>€</span>
        </div>
        <button
          type="button"
          className="settings-primary"
          disabled={newIncome === null || newIncome <= 0 || newIncome === income}
          onClick={async () => {
            if (newIncome === null || newIncome <= 0) return
            await onSaveIncome(newIncome)
            notify('Rendimento guardado')
          }}
        >
          Guardar rendimento
        </button>
      </section>

      <section>
        <h2>Som</h2>
        <button
          type="button"
          role="switch"
          aria-checked={sound}
          className="settings-switch"
          onClick={async () => {
            await saveSound(!sound)
            setSound(!sound)
          }}
        >
          <span>Sons da app</span>
          <span className="settings-switch-state">{sound ? 'Ligado' : 'Desligado'}</span>
        </button>
        <p className="settings-credit">O canto da poupa ao abrir, o bater de bico da cegonha ao criar uma conta fixa a ave de cada despesa ao guardá-la (pardal, guarda-rios ou pega-rabuda), a galinha ao guardar uma entrada, o gaio, o cuco ou a águia ao criar uma poupança, uma dívida ou um investimento e o mocho ao criar um orçamento.</p>
        <button type="button" className="settings-secondary" onClick={() => setCreditsOpen(true)}>Créditos dos sons</button>
      </section>

      <section>
        <h2>Simulação do tempo</h2>
        <button
          type="button"
          role="switch"
          aria-checked={simulation.enabled}
          className="settings-switch"
          onClick={() => void setSimulationEnabled(!simulation.enabled)}
        >
          <span>Avançar no tempo para testar</span>
          <span className="settings-switch-state">{simulation.enabled ? 'Ligado' : 'Desligado'}</span>
        </button>
        <p>
          Com isto ligado aparece, no topo de cada ecrã, um botão para avançar um dia de cada vez e ver como a app se
          comporta (folga, calendário, contas a chegar, fim do mês). Os movimentos que registares ficam com a data
          simulada. Ao desligar, a app volta ao dia real.
        </p>
      </section>

      <section>
        <h2>Cópia de segurança</h2>
        <p>
          Os teus dados ficam só neste aparelho. Guarda uma cópia num ficheiro para os recuperares ou para os
          passares para outro aparelho.
        </p>
        <p className="settings-last">
          {lastBackup ? `Última cópia: ${fullDay(lastBackup)}.` : 'Ainda não fizeste nenhuma cópia.'}
        </p>
        <button type="button" className="settings-primary" onClick={exportBackup}>Exportar cópia</button>
        <button type="button" className="settings-secondary" onClick={() => fileInput.current?.click()}>
          Importar cópia
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="Ficheiro da cópia"
          onChange={(e) => void chooseFile(e.target.files?.[0])}
        />

        <div aria-live="polite">
          {problem && <p className="settings-problem">{problem}</p>}
          {incoming && (
            <div className="settings-confirm">
              <p>
                <strong>Cópia encontrada:</strong>{' '}
                {countText(incoming.transactions.length, incoming.bills.length, incoming.goals.length, incoming.budgets.length)},
                rendimento de {formatEuros(incoming.setup.income)}
                {incoming.exportedAt ? `, feita a ${fullDay(incoming.exportedAt.slice(0, 10))}` : ''}.
              </p>
              <p>
                Isto <strong>substitui todos os dados que tens agora</strong> ({countText(current.transactions, current.bills, current.goals, current.budgets)}).
                Se quiseres guardá-los, exporta uma cópia primeiro.
              </p>
              <button type="button" className="settings-danger" onClick={confirmRestore}>Substituir os meus dados</button>
              <button type="button" className="settings-secondary" onClick={() => setIncoming(null)}>Cancelar</button>
            </div>
          )}
        </div>
      </section>

      <section>
        <h2>Ajuda</h2>
        <button type="button" className="settings-secondary" onClick={() => setIntroOpen(true)}>Ver a apresentação</button>
      </section>

      <section>
        <h2>Apagar tudo</h2>
        <p>
          Apaga todos os movimentos, contas fixas, objetivos e orçamentos, e o rendimento, e volta ao início. Só
          afeta este aparelho.
        </p>
        {!confirmReset ? (
          <button type="button" className="settings-secondary" onClick={() => setConfirmReset(true)}>
            Apagar todos os dados
          </button>
        ) : (
          <div className="settings-confirm" role="alert">
            <p>
              Isto <strong>apaga tudo o que tens agora</strong> ({countText(current.transactions, current.bills, current.goals, current.budgets)}) e
              não dá para anular. Se quiseres guardá-los, exporta uma cópia primeiro.
            </p>
            <button type="button" className="settings-danger" onClick={() => void reset()}>Sim, apagar tudo</button>
            <button type="button" className="settings-secondary" onClick={() => setConfirmReset(false)}>Não apagar</button>
          </div>
        )}
      </section>
      <p className="settings-credit">Versão {__APP_VERSION__}</p>
      {creditsOpen && <Credits onClose={() => setCreditsOpen(false)} />}
      {introOpen && <Intro replay onDone={() => setIntroOpen(false)} />}
    </div>
  )
}
