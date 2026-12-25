import { useEffect } from 'react'
import { playSound } from '../audio/play'
import { birdImages, goalBirdImages } from '../birds'
import stork from '../birds/stork.svg'
import swallow from '../birds/swallow.svg'
import './Birds.css'

interface Bird {
  image: string
  name: string
  meaning: string
  note: string
  /** file in public/sounds, for the birds that have a call */
  sound?: string
}

const birds: Bird[] = [
  { image: birdImages.hoopoe, name: 'Poupa', meaning: 'sem gastos', note: 'É ave e é verbo.', sound: 'hoopoe.mp3' },
  { image: birdImages.sparrow, name: 'Pardal', meaning: 'gastos pequenos (até 25 % da folga)', note: 'Modesto, vive de migalhas.', sound: 'sparrow.mp3' },
  { image: birdImages.kingfisher, name: 'Guarda-rios', meaning: 'dentro da folga', note: 'Espera e apanha só o que precisa.', sound: 'kingfisher.mp3' },
  { image: birdImages.magpie, name: 'Pega-rabuda', meaning: 'acima da folga', note: 'Não resiste ao que brilha.', sound: 'magpie.mp3' },
  { image: stork, name: 'Cegonha', meaning: 'contas fixas', note: 'Volta todos os anos ao mesmo ninho.', sound: 'stork.mp3' },
  { image: swallow, name: 'Andorinha', meaning: 'movimentos', note: 'Vai e vem, sempre em movimento.' },
  { image: birdImages.hen, name: 'Galinha', meaning: 'dinheiro a entrar', note: 'A dos ovos de ouro.', sound: 'hen.mp3' },
  { image: goalBirdImages.owl, name: 'Mocho', meaning: 'orçamentos', note: 'Vê tudo, mesmo de noite.', sound: 'owl.mp3' },
  { image: goalBirdImages['bee-eater'], name: 'Abelharuco', meaning: 'poupar para um plano', note: 'Chega de África com o bom tempo.' },
  { image: goalBirdImages.jay, name: 'Gaio', meaning: 'fundo de emergência', note: 'Enterra bolotas para o inverno.', sound: 'jay.mp3' },
  { image: goalBirdImages.cuckoo, name: 'Cuco', meaning: 'dívida', note: 'Vive à custa do ninho dos outros.', sound: 'cuckoo.mp3' },
  { image: goalBirdImages.eagle, name: 'Águia', meaning: 'investimento', note: 'Vê longe e sobe com as correntes.', sound: 'eagle.mp3' },
].sort((a, b) => a.name.localeCompare(b.name, 'pt'))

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
      <ul>
        {birds.map((b) => (
          <li key={b.name}>
            <img src={b.image} alt="" />
            <div>
              <h3>{b.name}: <span>{b.meaning}</span></h3>
              <p>{b.note}</p>
            </div>
            {b.sound && (
              <button type="button" className="birds-play" aria-label={`Ouvir ${b.name}`} onClick={() => void playSound(b.sound!, { always: true })}>
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.500v13l11-6.500z" />
                </svg>
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
