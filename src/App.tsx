import { useState } from 'react'
import './App.css'

const ecras = ['Hoje', 'Contas fixas', 'Orçamentos', 'Objetivos'] as const
type Ecra = (typeof ecras)[number]

export default function App() {
  const [ecra, setEcra] = useState<Ecra>('Hoje')

  return (
    <div className="casca">
      <main>
        <h1>{ecra}</h1>
      </main>
      <nav aria-label="Principal">
        {ecras.map((e) => (
          <button key={e} aria-current={e === ecra ? 'page' : undefined} onClick={() => setEcra(e)}>
            {e}
          </button>
        ))}
      </nav>
    </div>
  )
}
