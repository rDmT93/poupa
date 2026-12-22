/** Todos os valores em cêntimos (inteiros). */

const formatador = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
})

/** Milhares com ponto, como nos mocks (o pt-PT do Intl usaria um espaço). */
export function formatarEuros(cent: number): string {
  return formatador
    .formatToParts(cent / 100)
    .map((p) => (p.type === 'group' ? '.' : p.value))
    .join('')
}

/** Converte o que a pessoa escreve ("1450", "1.450,50", "22,5 €") em cêntimos; null se inválido. */
export function lerEuros(texto: string): number | null {
  let t = texto.replace(/[€\s]/g, '')
  if (t === '') return null
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
  return Math.round(parseFloat(t) * 100)
}
