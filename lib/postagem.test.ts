import { describe, it, expect } from 'vitest'
import { msPostagemRelevante } from './postagem'

const MIN = 60000

describe('msPostagemRelevante', () => {
  it('nao postada -> null (nao entra na media)', () => {
    expect(msPostagemRelevante(null, '2026-07-03T13:39:31Z', '2026-07-08')).toBeNull()
  })
  it('coleta no mesmo dia / sem data -> conta desde created (fallback)', () => {
    expect(msPostagemRelevante('2026-06-02T12:09:00Z', '2026-06-02T12:00:00Z', null)).toBe(9 * MIN)
  })
  // Incidente 06/07: COT-2026-2501 ganha 03/07, coleta 08/07. Janela abre 06/07 08:00 BRT (11:00Z).
  // Postou 08:27 BRT -> atraso REAL 27min (o bug contava ~4187min desde a atribuicao).
  it('ganha dias antes da coleta -> conta desde a janela, nao a atribuicao', () => {
    expect(msPostagemRelevante('2026-07-06T11:27:09Z', '2026-07-03T13:39:31Z', '2026-07-08')).toBe(27 * MIN + 9000)
  })
  it('janela recua de fim de semana pra sexta (coleta segunda)', () => {
    // coleta seg 22/06; -2 = sab 20 -> sex 19 08:00 BRT (11:00Z); postou 11:30Z -> 30min
    expect(msPostagemRelevante('2026-06-19T11:30:00Z', '2026-06-15T09:00:00Z', '2026-06-22')).toBe(30 * MIN)
  })
  it('postada antes da janela abrir -> clamp 0', () => {
    expect(msPostagemRelevante('2026-07-04T10:00:00Z', '2026-07-03T13:39:31Z', '2026-07-08')).toBe(0)
  })
})
