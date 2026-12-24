import { useEffect, useState } from 'react'
import { birdImages } from '../birds'
import './Intro.css'

interface Props {
  /** true when opened again from Definições: the last button then says "Fechar" */
  replay?: boolean
  onDone: () => void
}

const flock = [
  { image: birdImages.hoopoe, name: 'Poupa', meaning: 'não gastaste nada' },
  { image: birdImages.sparrow, name: 'Pardal', meaning: 'gasto pequeno' },
  { image: birdImages.kingfisher, name: 'Guarda-rios', meaning: 'dentro da folga' },
  { image: birdImages.magpie, name: 'Pega-rabuda', meaning: 'acima da folga' },
]

const pages = [
  {
    title: 'Quanto posso gastar hoje?',
    body: (
      <>
        <p>A Poupa responde a esta pergunta todos os dias. Ao valor chama-se <strong>folga</strong>: o que podes gastar hoje sem estragar o mês.</p>
        <p className="intro-sum">
          Rendimento − contas fixas − objetivos, a dividir pelos dias que faltam.
        </p>
        <p>Gastaste menos? A folga dos dias seguintes aumenta. Gastaste mais? Reparte-se pelos dias que faltam.</p>
      </>
    ),
    art: <img src={birdImages.hoopoe} alt="" className="intro-hero" />,
  },
  {
    title: 'Uma ave para cada gasto',
    body: (
      <>
        <p>Quando escreves uma despesa, a ave muda ao mesmo tempo e mostra como o dia vai ficar. Nunca é só a cor: há sempre uma ave.</p>
        <ul className="intro-flock">
          {flock.map((b) => (
            <li key={b.name}>
              <img src={b.image} alt="" />
              <strong>{b.name}</strong>
              <span>{b.meaning}</span>
            </li>
          ))}
        </ul>
      </>
    ),
    art: null,
  },
  {
    title: 'Regista em segundos',
    body: (
      <>
        <p>Tudo é escrito por ti, à mão. A Poupa não se liga ao banco e não mexe no teu dinheiro.</p>
        <ul className="intro-list">
          <li><strong>Botão +</strong> para despesas, entradas e contas fixas.</li>
          <li><strong>Objetivos</strong> para poupar, pagar uma dívida ou investir.</li>
          <li><strong>Orçamentos</strong> para vigiar as categorias onde gastas mais.</li>
          <li><strong>Fim do mês</strong> mostra se sobrou, ficou certo ou passaste.</li>
        </ul>
      </>
    ),
    art: null,
  },
  {
    title: 'Os dados ficam contigo',
    body: (
      <>
        <p>Não há conta nem servidor. Tudo fica guardado neste aparelho e a app funciona sem internet.</p>
        <p>Por isso, guarda de vez em quando uma <strong>cópia de segurança</strong> (Definições, a roda dentada), para não perderes nada se trocares de telemóvel.</p>
      </>
    ),
    art: <img src={birdImages.kingfisher} alt="" className="intro-hero" />,
  },
]

/** The first screens the app shows: what the allowance is, what the birds mean, how to register, where the data lives. */
export default function Intro({ replay = false, onDone }: Props) {
  const [index, setIndex] = useState(0)
  const page = pages[index]
  const last = index === pages.length - 1

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone()
      else if (e.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, pages.length - 1))
      else if (e.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])

  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Apresentação">
      <div className="intro-top">
        <span className="intro-brand">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="34" height="34" />
          Poupa
        </span>
        {!last && <button type="button" onClick={onDone}>{replay ? 'Fechar' : 'Saltar'}</button>}
      </div>

      <div className="intro-page" key={index}>
        {page.art}
        <h1>{page.title}</h1>
        {page.body}
      </div>

      <div className="intro-bottom">
        <div className="intro-dots" role="img" aria-label={`Passo ${index + 1} de ${pages.length}`}>
          {pages.map((_, i) => <i key={i} className={i === index ? 'is-on' : undefined} />)}
        </div>
        <div className="intro-buttons">
          {index > 0 && <button type="button" className="intro-back" onClick={() => setIndex(index - 1)}>Voltar</button>}
          <button type="button" className="intro-next" onClick={() => (last ? onDone() : setIndex(index + 1))}>
            {last ? (replay ? 'Fechar' : 'Começar') : 'Seguinte'}
          </button>
        </div>
      </div>
    </div>
  )
}
