import { useEffect } from 'react'
import './Credits.css'

const BY_NC_SA = { name: 'CC BY-NC-SA 4.0', url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' }
const CC0 = { name: 'CC0 (domínio público)', url: 'https://creativecommons.org/publicdomain/zero/1.0/' }

const sounds = [
  {
    title: 'Canto da poupa',
    when: 'toca uma vez ao abrir a app',
    code: 'XC659749',
    url: 'https://xeno-canto.org/659749',
    author: 'Olivier Swift',
    place: 'Arboussols (Pirenéus Orientais), França, 2021',
    license: BY_NC_SA,
  },
  {
    title: 'Bater de bico da cegonha-branca',
    when: 'toca ao criar uma conta fixa',
    code: 'XC1103877',
    url: 'https://xeno-canto.org/1103877',
    author: 'Petter Westberg',
    place: 'Fulltofta (Hörby), Suécia, 2026',
    license: BY_NC_SA,
  },
  {
    title: 'Piar do pardal',
    when: 'toca ao guardar uma despesa que fica dentro do limite do pardal',
    code: 'XC1152146',
    url: 'https://xeno-canto.org/1152146',
    author: 'Philippe Grange',
    place: 'La Roche-sur-Yon, França, 2026',
    license: CC0,
  },
  {
    title: 'Assobio do guarda-rios',
    when: 'toca ao guardar uma despesa dentro da folga do dia',
    code: 'XC903003',
    url: 'https://xeno-canto.org/903003',
    author: 'Teet Sirotkin',
    place: 'Lankaran, Azerbaijão, 2024',
    license: BY_NC_SA,
  },
  {
    title: 'Cacarejar da galinha',
    when: 'toca ao guardar uma entrada',
    code: 'XC978471',
    url: 'https://xeno-canto.org/978471',
    author: 'Chi-Hsuan Shao',
    place: 'Jardim Botânico de Singapura, 2025',
    license: BY_NC_SA,
  },
  {
    title: 'Chacarejar da pega-rabuda',
    when: 'toca ao guardar uma despesa acima da folga do dia',
    code: 'XC1166972',
    url: 'https://xeno-canto.org/1166972',
    author: 'Johannes Worona',
    place: 'Frankfurt, Alemanha, 2026',
    license: BY_NC_SA,
  },
  {
    title: 'Grito do gaio-comum',
    when: 'toca ao criar uma poupança',
    code: 'XC1083938',
    url: 'https://xeno-canto.org/1083938',
    author: 'Marketa Rusarova',
    place: 'Jindřichov (Olomouc), Chéquia, 2026',
    license: BY_NC_SA,
  },
  {
    title: 'Cantar do cuco-canoro',
    when: 'toca ao criar uma dívida',
    code: 'XC898348',
    url: 'https://xeno-canto.org/898348',
    author: 'Théo Treels',
    place: 'Arles, França, 2024',
    license: BY_NC_SA,
  },
  {
    title: 'Chamada da águia-calçada',
    when: 'toca ao criar um investimento',
    code: 'XC1158319',
    url: 'https://xeno-canto.org/1158319',
    author: 'João Ferreira Tomás',
    place: 'Valdelosa (Salamanca), Espanha, 2026',
    license: BY_NC_SA,
  },
  {
    title: 'Chamada do mocho-galego',
    when: 'toca ao criar um orçamento',
    code: 'XC1053541',
    url: 'https://xeno-canto.org/1053541',
    author: 'Esperanza Poveda',
    place: 'La Cruz (Córdoba), Espanha, 2025',
    license: BY_NC_SA,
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
      <p>Os sons da app são gravações de aves do xeno-canto, editadas para a Poupa. Nas licenças com "NC", o uso é só não comercial.</p>
      <ul>
        {sounds.map((s) => (
          <li key={s.code}>
            <h2>{s.title}</h2>
            <p className="credits-when">{s.when}</p>
            <p>
              Gravação{' '}
              <a href={s.url} target="_blank" rel="noopener noreferrer">{s.code}</a> de {s.author} (xeno-canto), {s.place}.
              Licença{' '}
              <a href={s.license.url} target="_blank" rel="noopener noreferrer">{s.license.name}</a>.
            </p>
            <p>Foi cortada, limpa de ruído e ajustada para esta app.</p>
          </li>
        ))}
      </ul>
      <p className="credits-note">
        As licenças aplicam-se aos ficheiros de som, não ao código da app.
      </p>
    </div>
  )
}
