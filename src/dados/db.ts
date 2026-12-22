import Dexie, { type EntityTable } from 'dexie'

export interface Movimento {
  id?: number
  tipo: 'despesa' | 'entrada'
  valor: number // cêntimos, sempre positivo
  data: string // AAAA-MM-DD
  categoria?: string
  nota?: string
}

export interface Definicao {
  chave: string
  valor: unknown
}

class PoupaDB extends Dexie {
  movimentos!: EntityTable<Movimento, 'id'>
  definicoes!: EntityTable<Definicao, 'chave'>

  constructor() {
    super('poupa')
    this.version(1).stores({
      movimentos: '++id, data, tipo',
      definicoes: 'chave',
    })
  }
}

export const db = new PoupaDB()
