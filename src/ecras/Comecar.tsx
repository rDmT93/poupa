import { useState } from 'react'
import { diasQueFaltam, hojeISO } from '../calculo/datas'
import { formatarEuros, lerEuros } from '../calculo/dinheiro'
import { folgaDeHoje } from '../calculo/folga'
import './Comecar.css'

interface Props {
  aoComecar: (rendimento: number, inicio: string) => void
}

export default function Comecar({ aoComecar }: Props) {
  const [texto, setTexto] = useState('')
  const inicio = hojeISO()
  const rendimento = lerEuros(texto)
  const dias = diasQueFaltam(inicio)
  const folga = rendimento === null ? null : folgaDeHoje(rendimento, 0, dias)

  return (
    <div className="comecar">
      <header>
        <span className="comecar-marca">
          <img src={`${import.meta.env.BASE_URL}icone.svg`} alt="" width="38" height="38" />
          Poupa
        </span>
        <h1>Diz quanto recebes e ficas a saber quanto podes gastar por dia</h1>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (rendimento !== null && rendimento > 0) aoComecar(rendimento, inicio)
        }}
      >
        <label htmlFor="rendimento">Quanto recebes por mês</label>
        <div className="comecar-campo">
          <input
            id="rendimento"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <span>€</span>
        </div>

        <div className="comecar-resultado" aria-live="polite">
          <span>Folga por dia, até ao fim do mês</span>
          <strong>{folga === null ? '—' : formatarEuros(folga)}</strong>
        </div>

        <button type="submit" disabled={rendimento === null || rendimento <= 0}>
          Começar com esta folga
        </button>
      </form>
    </div>
  )
}
