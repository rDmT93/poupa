import { db } from './db'

/** Rendimento mensal previsto, em cêntimos, e o dia em que a pessoa começou. */
export interface Arranque {
  rendimento: number
  inicio: string
}

export async function lerArranque(): Promise<Arranque | null> {
  const [r, i] = await Promise.all([db.definicoes.get('rendimento'), db.definicoes.get('inicio')])
  if (!r || !i) return null
  return { rendimento: r.valor as number, inicio: i.valor as string }
}

export async function guardarArranque(a: Arranque): Promise<void> {
  await db.definicoes.bulkPut([
    { chave: 'rendimento', valor: a.rendimento },
    { chave: 'inicio', valor: a.inicio },
  ])
}
