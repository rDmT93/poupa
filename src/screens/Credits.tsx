import { useEffect } from 'react'
import './Credits.css'

const license = { name: 'CC BY-NC-SA 4.0', url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' }

const sounds = [
  {
    title: 'Canto da poupa',
    when: 'toca uma vez ao abrir a app',
    code: 'XC659749',
    url: 'https://xeno-canto.org/659749',
    author: 'Olivier Swift',
    place: 'Arboussols (Pirenéus Orientais), França, 2021',
  },
  {
    title: 'Bater de bico da cegonha-branca',
    when: 'toca ao criar uma conta fixa',
    code: 'XC1103877',
    url: 'https://xeno-canto.org/1103877',
    author: 'Petter Westberg',
    place: 'Fulltofta (Hörby), Suécia, 2026',
  },
]

export default function Credits({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="credits" role="dialog" aria-modal="true" aria-label="Créditos">
      <div className="credits-top">
        <h1>Créditos</h1>
        <button type="button" onClick={onClose}>Fechar</button>
      </div>
      <p>Os sons da app são gravações de aves do xeno-canto, editadas para a Poupa.</p>
      <ul>
        {sounds.map((s) => (
          <li key={s.code}>
            <h2>{s.title}</h2>
            <p className="credits-when">{s.when}</p>
            <p>
              Gravação{' '}
              <a href={s.url} target="_blank" rel="noopener noreferrer">{s.code}</a> de {s.author} (xeno-canto), {s.place}.
              Licença{' '}
              <a href={license.url} target="_blank" rel="noopener noreferrer">{license.name}</a>.
            </p>
            <p>Foi cortada, limpa de ruído e ajustada para esta app.</p>
          </li>
        ))}
      </ul>
      <p className="credits-note">
        As licenças aplicam-se aos ficheiros de som, não ao código da app, e permitem só uso não comercial.
      </p>
    </div>
  )
}
