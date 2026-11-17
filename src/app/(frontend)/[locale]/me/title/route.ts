import { type NextRequest, NextResponse } from 'next/server'

import { isLocale } from '@/i18n/config'
import { catalog } from '@/lib/catalog'
import { snapOf } from '@/lib/catalog/snap'

// A title picked in the log dialog: what the diary keeps of it, and its cuts when it has facts.
export async function GET(req: NextRequest, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const kind = req.nextUrl.searchParams.get('kind')
  const key = req.nextUrl.searchParams.get('key') ?? ''
  if (!isLocale(locale) || (kind !== 'movie' && kind !== 'tv') || !key) return NextResponse.json(null, { status: 400 })
  const d = await catalog().title(kind, key, locale)
  if (!d) return NextResponse.json(null, { status: 404 })
  return NextResponse.json({ snap: snapOf(d), cuts: d.book?.cuts ?? [] })
}
