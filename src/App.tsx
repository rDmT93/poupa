import { useEffect, useState } from 'react'
import './App.css'
import { guardarArranque, lerArranque, type Arranque } from './dados/definicoes'
import Comecar from './ecras/Comecar'

const ecras = ['Hoje', 'Contas fixas', 'Orçamentos', 'Objetivos'] as const
type Ecra = (typeof ecras)[number]

export default function App() {
  const [ecra, setEcra] = useState<Ecra>('Hoje')
  // undefined = a carregar; null = ainda não começou
  const [arranque, setArranque] = useState<Arranque | null | undefined>(undefined)

  useEffect(() => {
    lerArranque().then(setArranque)
  }, [])

  if (arranque === undefined) return null

  if (arranque === null) {
    return (
      <Comecar
        aoComecar={async (rendimento, inicio) => {
          const novo = { rendimento, inicio }
          await guardarArranque(novo)
          setArranque(novo)
        }}
      />
    )
  }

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
