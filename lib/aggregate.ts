import { previousWeekWindow } from './dateWindow'
import { buildFiscalData, fetchFiscalRaw } from './sources/fiscal'
import { buildSuporteData, fetchSuporteEntregas, type SuporteEntrega } from './sources/suporte'
import { buildCloserData, fetchCloserRaw } from './sources/closer'
import { buildSlaData, fetchSlaRaw } from './sources/sla'
import type { RelatorioSemanal } from './types'

interface Injected {
  fiscalRaw: Awaited<ReturnType<typeof fetchFiscalRaw>>
  suporteEntregas: SuporteEntrega[]
  closerRaw: Awaited<ReturnType<typeof fetchCloserRaw>>
  slaRaw: Awaited<ReturnType<typeof fetchSlaRaw>>
}

/** Se `injected` vier, usa os dados (testes). Senão, puxa tudo das fontes. */
export async function buildRelatorio(ref: Date, injected?: Injected): Promise<RelatorioSemanal> {
  const w = previousWeekWindow(ref)
  const data = injected ?? await pullAll(w.fromISO, w.toISO)
  const sla = buildSlaData(data.slaRaw)
  return {
    semanaLabel: w.label,
    fiscal: buildFiscalData({ ...data.fiscalRaw, slaCicloMs: sla.slaCicloMs, faseMaisLenta: sla.faseMaisLenta }),
    suporte: buildSuporteData(data.suporteEntregas),
    closer: buildCloserData(data.closerRaw),
  }
}

async function pullAll(fromISO: string, toISO: string): Promise<Injected> {
  const [fiscalRaw, suporteEntregas, closerRaw, slaRaw] = await Promise.all([
    fetchFiscalRaw(fromISO, toISO), fetchSuporteEntregas(fromISO, toISO), fetchCloserRaw(fromISO, toISO), fetchSlaRaw(fromISO, toISO),
  ])
  return { fiscalRaw, suporteEntregas, closerRaw, slaRaw }
}
