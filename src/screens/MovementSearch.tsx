import { useState } from 'react'
import { activeFilterCount, emptyFilter, type MovementFilter } from '../calc/movementFilter'
import { parseEuros, toInputText } from '../calc/money'
import type { Category } from '../data/categories'
import './MovementSearch.css'

interface Props {
  filter: MovementFilter
  onChange: (filter: MovementFilter) => void
  categories: Category[] // the ones that can be picked
  /** how many movements match, shown while a filter is set */
  matches: number
}

const amountText = (cents: number | null) => (cents === null ? '' : toInputText(cents))
const cleanAmount = (text: string) => text.replace(/[^\d,.]/g, '')

/** Search box and the filters of the movements list. */
export default function MovementSearch({ filter, onChange, categories, matches }: Props) {
  const [moreOpen, setMoreOpen] = useState(activeFilterCount({ ...filter, text: '' }) > 0)
  // the amounts are typed as text and turned into cents when valid
  const [minText, setMinText] = useState(amountText(filter.min))
  const [maxText, setMaxText] = useState(amountText(filter.max))
  const set = (changes: Partial<MovementFilter>) => onChange({ ...filter, ...changes })
  const count = activeFilterCount(filter)
  const others = activeFilterCount({ ...filter, text: '' })

  return (
    <div className="movement-search" role="search">
      <input
        type="search"
        aria-label="Pesquisar movimentos"
        placeholder="Pesquisar por nome, nota ou categoria"
        value={filter.text}
        onChange={(e) => set({ text: e.target.value })}
      />
      <button type="button" className="movement-search-more" aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)}>
        Filtros{others > 0 ? ` (${others})` : ''}
      </button>

      {moreOpen && (
        <div className="movement-search-filters">
          <label>
            Categoria
            <select value={filter.category} onChange={(e) => set({ category: e.target.value })}>
              <option value="">Todas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
          <div className="movement-search-pair">
            <label>
              De
              <input type="date" value={filter.from} max={filter.to || undefined} onChange={(e) => set({ from: e.target.value })} />
            </label>
            <label>
              Até
              <input type="date" value={filter.to} min={filter.from || undefined} onChange={(e) => set({ to: e.target.value })} />
            </label>
          </div>
          <div className="movement-search-pair">
            <label>
              Valor mínimo (€)
              <input
                inputMode="decimal"
                placeholder="0"
                value={minText}
                onChange={(e) => {
                  const text = cleanAmount(e.target.value)
                  setMinText(text)
                  set({ min: text === '' ? null : parseEuros(text) })
                }}
              />
            </label>
            <label>
              Valor máximo (€)
              <input
                inputMode="decimal"
                placeholder="sem limite"
                value={maxText}
                onChange={(e) => {
                  const text = cleanAmount(e.target.value)
                  setMaxText(text)
                  set({ max: text === '' ? null : parseEuros(text) })
                }}
              />
            </label>
          </div>
        </div>
      )}

      {count > 0 && (
        <div className="movement-search-status" aria-live="polite">
          <span>{matches === 0 ? 'Nenhum movimento encontrado' : matches === 1 ? '1 movimento encontrado' : `${matches} movimentos encontrados`}</span>
          <button
            type="button"
            onClick={() => {
              setMinText('')
              setMaxText('')
              onChange(emptyFilter)
            }}
          >
            Limpar
          </button>
        </div>
      )}
    </div>
  )
}
