import { describe, expect, it } from 'vitest'
import { aindaPodesGastarHoje, dinheiroParaOMes, folgaDeHoje } from './folga'

describe('folga', () => {
  it('exemplo dos mocks: 1.450 − 590 − 160 = 700 €; 700 ÷ 31 = 22,58 €', () => {
    const mes = dinheiroParaOMes({ rendimento: 145000, contasFixas: 59000, objetivos: 16000 })
    expect(mes).toBe(70000)
    expect(folgaDeHoje(mes, 0, 31)).toBe(2258)
  })

  it('22 de dezembro: 480 € gastos antes, 10 dias → 22 €; menos 6,60 € = 15,40 €', () => {
    const folga = folgaDeHoje(70000, 48000, 10)
    expect(folga).toBe(2200)
    expect(aindaPodesGastarHoje(folga, 660)).toBe(1540)
  })
})
