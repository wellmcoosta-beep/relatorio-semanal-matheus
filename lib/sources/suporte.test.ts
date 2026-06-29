import { describe, it, expect } from 'vitest'
import { buildSuporteData } from './suporte'

// Espelha suporte_entregas: status_sla (balde) + motivo_atraso (dropdown do sistema:
// "Atraso externo (cliente/terceiro)" | "Atraso interno (nosso)").
const entregas = [
  { status_sla: 'no_prazo', motivo_atraso: null },
  { status_sla: 'antecipada', motivo_atraso: null },
  { status_sla: 'atrasada', motivo_atraso: 'Atraso externo (cliente/terceiro)' },
  { status_sla: 'atrasada', motivo_atraso: 'Atraso externo (cliente/terceiro)' },
  { status_sla: 'atrasada', motivo_atraso: 'Atraso interno (nosso)' },
  { status_sla: 'sem_previsao', motivo_atraso: null }, // conta em viagens, fora do SLA
]

describe('buildSuporteData (fonte: suporte_entregas)', () => {
  it('bucketiza por status_sla e exclui sem_previsao do denominador da pontualidade', () => {
    const out = buildSuporteData(entregas)
    expect(out.viagens).toBe(6) // total concluídas (inclui sem_previsao)
    expect(out.noPrazo).toBe(1)
    expect(out.antecipadas).toBe(1)
    expect(out.atrasadas).toBe(3)
    expect(out.pontualidadePct).toBe(40) // (1+1) / 5 com-previsão; sem_previsao fora
  })

  it('agrupa ocorrências pelo motivo_atraso do próprio sistema (não recategoriza)', () => {
    const out = buildSuporteData(entregas)
    expect(out.ocorrencias).toHaveLength(2)
    expect(out.ocorrencias[0].categoria).toBe('Atraso externo (cliente/terceiro)')
    expect(out.ocorrencias[0].qtd).toBe(2)
    expect(out.ocorrencias.find((o) => o.categoria === 'Atraso interno (nosso)')?.qtd).toBe(1)
  })

  it('atrasada sem motivo registrado entra como "Não informado"', () => {
    const out = buildSuporteData([{ status_sla: 'atrasada', motivo_atraso: null }])
    expect(out.atrasadas).toBe(1)
    expect(out.ocorrencias[0].categoria).toBe('Não informado')
    expect(out.ocorrencias[0].qtd).toBe(1)
  })

  it('normaliza caixa/espaço do status_sla', () => {
    const out = buildSuporteData([{ status_sla: ' NO_PRAZO ', motivo_atraso: null }])
    expect(out.noPrazo).toBe(1)
    expect(out.pontualidadePct).toBe(100)
  })

  it('sem entregas → tudo zero e pontualidade 0', () => {
    const out = buildSuporteData([])
    expect(out.viagens).toBe(0)
    expect(out.pontualidadePct).toBe(0)
    expect(out.ocorrencias).toHaveLength(0)
  })
})
