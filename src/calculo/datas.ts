/** Datas como "AAAA-MM-DD" no fuso local, para não haver surpresas com UTC. */

export function paraISO(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${dia}`
}

export function hojeISO(): string {
  return paraISO(new Date())
}

/** Dias que faltam no mês, contando o próprio dia. */
export function diasQueFaltam(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number)
  const diasNoMes = new Date(a, m, 0).getDate()
  return diasNoMes - d + 1
}
