import { createClient } from '@supabase/supabase-js'
import { DateTime } from 'luxon'
import { pontualidade, rankOcorrencias } from '../metrics'
import type { SuporteData } from '../types'

const ZONE = 'America/Sao_Paulo'

// Espelha as colunas usadas de suporte_entregas (Supabase de cotações).
// status_sla é GENERATED: 'no_prazo' | 'antecipada' | 'atrasada' | 'sem_previsao'.
// motivo_atraso é texto livre (mesmo papel da antiga coluna "Motivo do Atraso" da planilha).
export interface SuporteEntrega {
  status_sla: string | null
  motivo_atraso: string | null
}

const norm = (s: string | null) => (s || '').trim().toLowerCase()

export function buildSuporteData(entregas: SuporteEntrega[]): SuporteData {
  const noPrazo = entregas.filter((e) => norm(e.status_sla) === 'no_prazo').length
  const antecipadas = entregas.filter((e) => norm(e.status_sla) === 'antecipada').length
  const atrasadas = entregas.filter((e) => norm(e.status_sla) === 'atrasada').length
  const viagens = entregas.length // total concluídas na semana (inclui sem_previsao)
  // Pontualidade só sobre entregas COM previsão (regra do /suporte/painel): exclui sem_previsao.
  const comPrevisao = noPrazo + antecipadas + atrasadas
  // Ocorrências de atraso: usa o próprio motivo_atraso do sistema (dropdown
  // externo/interno), sem recategorizar. Atrasada sem motivo → "Não informado".
  const motivos = entregas
    .filter((e) => norm(e.status_sla) === 'atrasada')
    .map((e) => (e.motivo_atraso || '').trim() || 'Não informado')
  const ocorrencias = rankOcorrencias(motivos)
  return {
    viagens,
    noPrazo,
    antecipadas,
    atrasadas,
    pontualidadePct: pontualidade({ total: comPrevisao, noPrazo, antecipadas }),
    ocorrencias,
  }
}

// I/O: entregas concluídas na semana, direto da tabela viva suporte_entregas.
// data_entrega é DATE → filtra pelos limites de data BRT da janela (sem conversão de fuso).
export async function fetchSuporteEntregas(fromISO: string, toISO: string): Promise<SuporteEntrega[]> {
  const sb = createClient(
    process.env.COTACOES_SUPABASE_URL!,
    process.env.COTACOES_SUPABASE_SERVICE_KEY!
  )
  const fromDate = DateTime.fromISO(fromISO, { zone: 'utc' }).setZone(ZONE).toISODate()!
  const toDate = DateTime.fromISO(toISO, { zone: 'utc' }).setZone(ZONE).toISODate()!
  const { data, error } = await sb
    .from('suporte_entregas')
    .select('status_sla, motivo_atraso')
    .gte('data_entrega', fromDate)
    .lte('data_entrega', toDate)
    .or('cancelado.is.null,cancelado.eq.false')
  if (error) throw error
  return (data || []) as SuporteEntrega[]
}
