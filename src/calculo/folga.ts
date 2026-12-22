/** Valores em cêntimos (inteiros) para evitar erros de vírgula flutuante. */

export function dinheiroParaOMes(p: {
  rendimento: number
  contasFixas: number
  objetivos: number
  transitado?: number
}): number {
  return p.rendimento - p.contasFixas - p.objetivos + (p.transitado ?? 0)
}

/** Folga de hoje = (dinheiro do mês − gastos dos dias anteriores) ÷ dias que faltam, contando hoje. */
export function folgaDeHoje(dinheiroMes: number, gastosDiasAnteriores: number, diasQueFaltam: number): number {
  return Math.round((dinheiroMes - gastosDiasAnteriores) / diasQueFaltam)
}

export function aindaPodesGastarHoje(folga: number, gastosDeHoje: number): number {
  return folga - gastosDeHoje
}
