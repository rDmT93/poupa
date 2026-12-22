import { useEffect, useState } from 'react'
import './App.css'
import { playStartupSound } from './audio/startup-sound'
import { readSetup, saveSetup, type Setup } from './data/settings'
import Start from './screens/Start'

const tabs = [
  { id: 'today', label: 'Hoje' },
  { id: 'fixed-bills', label: 'Contas fixas' },
  { id: 'budgets', label: 'Orçamentos' },
  { id: 'goals', label: 'Objetivos' },
] as const
type TabId = (typeof tabs)[number]['id']

export default function App() {
  const [tab, setTab] = useState<TabId>('today')
  // undefined = loading; null = the user has not started yet
  const [setup, setSetup] = useState<Setup | null | undefined>(undefined)

  useEffect(() => {
    playStartupSound()
  }, [])

  useEffect(() => {
    readSetup().then(setSetup)
  }, [])

  if (setup === undefined) return null

  if (setup === null) {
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

  return (
    <div className="shell">
      <main>
        <h1>{tabs.find((t) => t.id === tab)!.label}</h1>
      </main>
      <nav aria-label="Principal">
        {tabs.map((t) => (
          <button key={t.id} aria-current={t.id === tab ? 'page' : undefined} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
