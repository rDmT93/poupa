import { useEffect } from 'react'
import { birdImages, goalBirdImages } from '../birds'
import stork from '../birds/stork.svg'
import swallow from '../birds/swallow.svg'
import './Birds.css'

interface Bird {
  image: string
  name: string
  meaning: string
  note: string
}

const calendar: Bird[] = [
  { image: birdImages.hoopoe, name: 'Poupa', meaning: 'sem gastos', note: 'É ave e é verbo.' },
  { image: birdImages.sparrow, name: 'Pardal', meaning: 'gastos pequenos', note: 'Modesto, vive de migalhas.' },
  { image: birdImages.kingfisher, name: 'Guarda-rios', meaning: 'dentro da folga', note: 'Espera e apanha só o que precisa.' },
  { image: birdImages.magpie, name: 'Pega-rabuda', meaning: 'acima da folga', note: 'Não resiste ao que brilha.' },
]

const elsewhere: Bird[] = [
  { image: stork, name: 'Cegonha', meaning: 'contas fixas', note: 'Volta todos os anos ao mesmo ninho.' },
  { image: swallow, name: 'Andorinha', meaning: 'movimentos', note: 'Vai e vem, sempre em movimento.' },
  { image: birdImages.hen, name: 'Galinha', meaning: 'dinheiro a entrar', note: 'A dos ovos de ouro.' },
  { image: goalBirdImages.owl, name: 'Mocho', meaning: 'orçamentos', note: 'Vê tudo, mesmo de noite.' },
  { image: goalBirdImages['bee-eater'], name: 'Abelharuco', meaning: 'poupar para um plano', note: 'Chega de África com o bom tempo.' },
  { image: goalBirdImages.jay, name: 'Gaio', meaning: 'fundo de emergência', note: 'Enterra bolotas para o inverno.' },
  { image: goalBirdImages.eagle, name: 'Águia', meaning: 'investimento', note: 'Vê longe e sobe com as correntes.' },
]

function Group({ title, subtitle, birds }: { title: string; subtitle: string; birds: Bird[] }) {
  return (
    <section>
      <div className="birds-head">
        <h2>{title}</h2>
        <span>{subtitle}</span>
      </div>
      <ul>
        {birds.map((b) => (
          <li key={b.name}>
            <img src={b.image} alt="" />
            <div>
              <h3>{b.name}: <span>{b.meaning}</span></h3>
              <p>{b.note}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Birds({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="birds" role="dialog" aria-modal="true" aria-label="As aves">
      <div className="birds-top">
        <h1>As aves</h1>
        <button type="button" onClick={onClose}>Fechar</button>
      </div>
      <Group title="No calendário" subtitle="como correu o dia" birds={calendar} />
      <Group title="No resto da app" subtitle="o que cada uma guarda" birds={elsewhere} />
    </div>
  )
}
