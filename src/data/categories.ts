export interface Category {
  id: string
  label: string // shown to the user (Portuguese)
}

export const expenseCategories: Category[] = [
  { id: 'groceries', label: 'Supermercado' },
  { id: 'restaurants', label: 'Restaurantes' },
  { id: 'transport', label: 'Transportes' },
  { id: 'home', label: 'Casa' },
  { id: 'health', label: 'Saúde' },
  { id: 'leisure', label: 'Lazer' },
  { id: 'shopping', label: 'Compras' },
]

/** "salary" is special: it replaces the expected income instead of adding to it. */
export const incomeCategories: Category[] = [
  { id: 'salary', label: 'Ordenado' },
  { id: 'subsidy', label: 'Subsídio' },
  { id: 'refund', label: 'Reembolso' },
  { id: 'sale', label: 'Venda' },
  { id: 'gift', label: 'Prenda' },
  { id: 'other', label: 'Outra' },
]
