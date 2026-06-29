import { NextRequest, NextResponse } from 'next/server'
import { buildRelatorio } from '@/lib/aggregate'
import { refDate } from '@/lib/dateWindow'
import { renderRelatorioHTML } from '@/lib/render'
import { htmlToPdf } from '@/lib/pdf'
import { postToDiscord } from '@/lib/discord'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '') || req.nextUrl.searchParams.get('secret')
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  try {
    // ?ref=YYYY-MM-DD gera a "semana anterior" a essa data (default: hoje → semana passada).
    const ref = refDate(req.nextUrl.searchParams.get('ref'), new Date())
    const rel = await buildRelatorio(ref)
    const pdf = await htmlToPdf(renderRelatorioHTML(rel))
    const dry = req.nextUrl.searchParams.get('dry') === '1'
    if (!dry) await postToDiscord(pdf, rel.semanaLabel)
    return NextResponse.json({ ok: true, semana: rel.semanaLabel, posted: !dry })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
