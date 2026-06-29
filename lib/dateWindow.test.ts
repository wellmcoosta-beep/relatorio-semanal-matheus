import { describe, it, expect } from 'vitest'
import { previousWeekWindow, refDate } from './dateWindow'

describe('previousWeekWindow', () => {
  it('numa segunda, retorna seg→dom da semana anterior em BRT', () => {
    // ref: segunda 2026-06-08 08:00 BRT
    const w = previousWeekWindow(new Date('2026-06-08T11:00:00Z'))
    // semana anterior = 01/06 (seg) 00:00 BRT até 07/06 (dom) 23:59:59.999 BRT
    expect(w.fromISO).toBe('2026-06-01T03:00:00.000Z') // 00:00 BRT = 03:00 UTC
    expect(w.toISO).toBe('2026-06-08T02:59:59.999Z')   // 23:59:59.999 BRT do dia 07
    expect(w.label).toBe('01–07 jun 2026')
  })
})

describe('refDate', () => {
  const fallback = new Date('2026-06-29T11:00:00Z')

  it('sem parâmetro, usa o fallback (hoje)', () => {
    expect(refDate(null, fallback)).toBe(fallback)
    expect(refDate('', fallback)).toBe(fallback)
  })

  it('data YYYY-MM-DD é ancorada ao meio-dia BRT (sem furo de fuso)', () => {
    // ref no dia 24/06 → semana anterior fechada = 15–21 jun
    const w = previousWeekWindow(refDate('2026-06-24', fallback))
    expect(w.label).toBe('15–21 jun 2026')
  })

  it('data inválida cai no fallback', () => {
    expect(refDate('banana', fallback)).toBe(fallback)
  })
})
