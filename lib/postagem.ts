// SLA de postagem: espelha transfast-cotacoes/lib/postagem.ts (FONTE DA REGRA — manter em sincronia).
// O tempo "que conta" comeca quando a carga fica relevante = max(created_at, abertura da janela),
// NAO na atribuicao. Janela = 08:00 BRT de (coleta - N_DIAS); se cair no fim de semana recua pra
// sexta. Coleta sem data / invalida => isenta => cai no fallback (conta desde created_at).
// Sem isto, uma carga ganha dias antes da coleta contava o tempo ocioso pre-janela e inflava a media.
const N_DIAS = 2
const HORA_ABRE = 8 // 08:00 BRT
const DATA_RE = /^\d{4}-\d{2}-\d{2}$/

function dataValida(s: string): boolean {
  if (!DATA_RE.test(s)) return false
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

function inicioJanela(dataColeta: string): Date {
  const [y, m, d] = dataColeta.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d, HORA_ABRE + 3, 0, 0)) // HORA_ABRE BRT = +3 em UTC
  dt.setUTCDate(dt.getUTCDate() - N_DIAS)
  const dow = dt.getUTCDay() // 0=dom, 6=sab
  if (dow === 6) dt.setUTCDate(dt.getUTCDate() - 1) // sabado -> sexta
  else if (dow === 0) dt.setUTCDate(dt.getUTCDate() - 2) // domingo -> sexta
  return dt
}

// ms de atraso da SLA de postagem, ancorado na janela. null se a carga nao foi postada (nao conta).
export function msPostagemRelevante(
  postadaEm: string | null,
  createdAtISO: string,
  dataColeta: string | null | undefined,
): number | null {
  if (!postadaEm) return null
  const created = Date.parse(createdAtISO)
  let inicio = created
  if (dataColeta && dataValida(dataColeta)) {
    const j = inicioJanela(dataColeta).getTime()
    if (j > created) inicio = j
  }
  return Math.max(0, Date.parse(postadaEm) - inicio)
}
