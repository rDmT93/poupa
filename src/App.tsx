import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import './App.css'
import { playStartupSound } from './audio/startup-sound'
import { monthOf, todayISO } from './calc/dates'
import { dueItems, fixedBillsTotal } from './calc/bills'
import { expenseCategoriesFor } from './calc/budgets'
import { depositDate, goalsReserve } from './calc/goals'
import { carriedInto, pendingMonths, shiftMonth, summariseMonth } from './calc/monthEnd'
import type { Entry } from './calc/budget'
import { closeMonth } from './data/closings'
import { db } from './data/db'
import { advanceDays, getSimulation, loadSimulation, resetSimulation, subscribeSimulation } from './data/simulation'
import { addMonthlyIncome, syncMonthlyIncome } from './data/monthlyIncome'
import { readIntroSeen, readSetup, saveIntroSeen, saveSetup, type Setup } from './data/settings'
import { transactionsOfMonth } from './data/transactions'
import { longDate } from './text/pt'
import Birds from './screens/Birds'
import Budgets from './screens/Budgets'
import FixedBills from './screens/FixedBills'
import Goals from './screens/Goals'
import Intro from './screens/Intro'
import MonthEnd from './screens/MonthEnd'
import Movements from './screens/Movements'
import Register from './screens/Register'
import Settings from './screens/Settings'
import Start from './screens/Start'
import Today from './screens/Today'

const icon = (paths: ReactNode) => (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {paths}
  </svg>
)

const tabs = [
  { id: 'today', label: 'Hoje', icon: icon(<><path d="M4 11.500 12 4l8 7.500V20H4z" /><path d="M10 20v-5h4v5" /></>) },
  { id: 'movements', label: 'Movimentos', icon: icon(<><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.500" cy="6" r="1" /><circle cx="4.500" cy="12" r="1" /><circle cx="4.500" cy="18" r="1" /></>) },
  { id: 'fixed-bills', label: 'Contas fixas', icon: icon(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></>) },
  { id: 'budgets', label: 'Orçamentos', icon: icon(<><path d="M12 3v9h9" /><path d="M20.500 15A9 9 0 1 1 9 3.500" /></>) },
  { id: 'goals', label: 'Objetivos', icon: icon(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>) },
] as const
type TabId = (typeof tabs)[number]['id']
/** Tabs whose + button opens their own form instead of the register sheet. */
const addLabel: Partial<Record<TabId, string>> = { 'fixed-bills': 'Adicionar conta fixa', budgets: 'Nova categoria', goals: 'Criar objetivo' }

/** Today's date, refreshed when the app comes back to the foreground (e.g. after midnight). */
function useToday(): string {
  const [today, setToday] = useState(todayISO)
  useEffect(() => {
    const refresh = () => setToday(todayISO())
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 60_000)
    const unsubscribe = subscribeSimulation(refresh) // the simulated day changed
    void loadSimulation()
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      clearInterval(timer)
      unsubscribe()
    }
  }, [])
  return today
}

export default function App() {
  const [tab, setTab] = useState<TabId>('today')
  // undefined = loading; null = the user has not started yet
  const [setup, setSetup] = useState<Setup | null | undefined>(undefined)
  // undefined = loading; false = the introduction was never shown on this device
  const [introSeen, setIntroSeen] = useState<boolean | undefined>(undefined)
  const [registering, setRegistering] = useState(false)
  // the + button on a screen with its own form (goals, budgets, fixed bills) opens that form
  const [adding, setAdding] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [birdsOpen, setBirdsOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const today = useToday()
  const simulation = useSyncExternalStore(subscribeSimulation, getSimulation)
  // this month's transactions; the query re-runs by itself whenever the data changes
  const entries: Entry[] = useLiveQuery(() => transactionsOfMonth(today), [today]) ?? []
  const bills = useLiveQuery(() => db.bills.toArray(), []) ?? []
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? []
  const goals = useLiveQuery(() => db.goals.toArray(), []) ?? []
  const deposits = useLiveQuery(() => db.deposits.toArray(), []) ?? []
  const budgets = useLiveQuery(() => db.budgets.toArray(), []) ?? []
  // the oldest day with any record, so the calendar of Hoje knows how far back it can go
  const firstRecord = useLiveQuery(async () => {
    const [tx] = await db.transactions.orderBy('date').limit(1).toArray()
    const paid = (await db.payments.toArray()).map((p) => p.paidOn)
    return [tx?.date, ...paid].filter((d): d is string => !!d).sort()[0] ?? null
  }, [])
  const closingsLoaded = useLiveQuery(() => db.closings.toArray(), [])
  const closings = closingsLoaded ?? []
  // the oldest month that ended and still has to be closed
  const pending = setup && closingsLoaded ? (pendingMonths(setup.startDate, today, closingsLoaded)[0] ?? null) : null
  const pendingEntries = useLiveQuery(async () => (pending ? transactionsOfMonth(`${pending}-01`) : null), [pending])

  useEffect(() => {
    playStartupSound()
  }, [])

  useEffect(() => {
    readSetup().then(setSetup)
    readIntroSeen().then(setIntroSeen)
  }, [])

  // the monthly income becomes an income entry of every month (also the new one when the day passes midnight)
  useEffect(() => {
    if (setup) void addMonthlyIncome(setup, today)
  }, [setup, today])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(timer)
  }, [toast])

  if (setup === undefined) return null

  if (setup === null) {
    if (introSeen === undefined) return null
    // only people starting from scratch see the introduction by themselves; it can be opened again in Definições
    if (!introSeen) {
      return (
        <Intro
          onDone={() => {
            setIntroSeen(true)
            void saveIntroSeen()
          }}
        />
      )
    }
    return (
      <Start
        onStart={async (income, startDate) => {
          const created = { income, startDate }
          await saveSetup(created)
          setSetup(created)
        }}
      />
    )
  }

  const baseFor = (month: string, carry: number) => ({
    income: setup.income,
    fixedBills: fixedBillsTotal(bills, payments, month),
    goals: goalsReserve(goals, deposits, month),
    carriedOver: carry,
  })
  const base = baseFor(monthOf(today), carriedInto(monthOf(today), closings))

  if (pending && pendingEntries) {
    const summary = summariseMonth({
      base: baseFor(pending, carriedInto(pending, closings)),
      entries: pendingEntries,
      month: pending,
      startDate: setup.startDate,
    })
    return (
      <MonthEnd
        key={pending}
        month={pending}
        summary={summary}
        goals={goals}
        nextBase={baseFor(shiftMonth(pending, 1), 0)}
        onConfirm={closeMonth}
      />
    )
  }
  if (pending) return null // still loading that month's transactions

  const expenseCats = expenseCategoriesFor(budgets)
  const upcoming = dueItems(bills, payments, today).filter((i) => !i.payment).slice(0, 2)

  return (
    <div className="shell">
      <main>
        {simulation.enabled && (
          <div className="sim-bar" role="group" aria-label="Simulação do tempo">
            <span>
              Simulação: <strong>{longDate(today)}</strong>
              {simulation.days > 0 && ` (+${simulation.days} ${simulation.days === 1 ? 'dia' : 'dias'})`}
            </span>
            <button type="button" onClick={() => void advanceDays(1)}>Avançar um dia</button>
            {simulation.days > 0 && <button type="button" onClick={() => void resetSimulation()}>Dia real</button>}
          </div>
        )}
        {tab === 'today' ? (
          <Today today={today} base={base} entries={entries} startDate={setup.startDate} onOpenSettings={() => setSettingsOpen(true)}
            baseFor={(month) => baseFor(month, carriedInto(month, closings))}
            earliestMonth={monthOf([setup.startDate, firstRecord, ...deposits.map(depositDate)].filter((d): d is string => !!d).sort()[0])}
            upcoming={upcoming}
            onOpenBills={() => setTab('fixed-bills')}
            onOpenBirds={() => setBirdsOpen(true)}
          />
        ) : tab === 'movements' ? (
          <Movements today={today} base={base} entries={entries} startDate={setup.startDate} bills={bills} payments={payments} goals={goals} deposits={deposits} expenseCats={expenseCats} />
        ) : tab === 'fixed-bills' ? (
          <FixedBills adding={adding} onAddingChange={setAdding} today={today} bills={bills} payments={payments} notify={setToast} />
        ) : tab === 'budgets' ? (
          <Budgets adding={adding} onAddingChange={setAdding} today={today} budgets={budgets} entries={entries} notify={setToast} />
        ) : tab === 'goals' ? (
          <Goals creating={adding} onCreatingChange={setAdding} today={today} goals={goals} deposits={deposits} notify={setToast} />
        ) : (
          <h1>{tabs.find((t) => t.id === tab)!.label}</h1>
        )}
      </main>
      <button type="button" className="add-button" aria-label={addLabel[tab] ?? 'Registar'} onClick={() => (tab in addLabel ? setAdding(true) : setRegistering(true))}>
        <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      {registering && (
        <Register
          today={today}
          base={base}
          entries={entries}
          expenseCats={expenseCats}
          onClose={() => setRegistering(false)}
          onSaved={(type) => {
            setRegistering(false)
            setToast(type === 'expense' ? 'Despesa guardada' : type === 'income' ? 'Entrada guardada' : 'Conta fixa guardada')
          }}
        />
      )}
      {birdsOpen && <Birds onClose={() => setBirdsOpen(false)} />}
      {settingsOpen && (
        <Settings
          today={today}
          income={setup.income}
          onSaveIncome={async (income) => {
            const updated = { ...setup, income }
            await saveSetup(updated)
            await syncMonthlyIncome(today, income)
            setSetup(updated)
          }}
          onRestored={async () => setSetup(await readSetup())}
          onReset={() => {
            setSettingsOpen(false)
            setTab('today')
            setSetup(null)
            void loadSimulation() // the wipe also cleared the saved simulation
          }}
          onClose={() => setSettingsOpen(false)}
          notify={setToast}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
      <nav aria-label="Principal">
        {tabs.map((t) => (
          <button key={t.id} aria-current={t.id === tab ? 'page' : undefined} onClick={() => { setAdding(false); setTab(t.id) }}>
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
