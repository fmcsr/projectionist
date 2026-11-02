import { type NextRequest, NextResponse } from 'next/server'

import { isLocale } from '@/i18n/config'
import { catalog } from '@/lib/catalog'

// Suggestions for the header search: the first few titles and people that match the query.
export async function GET(req: NextRequest, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const q = req.nextUrl.searchParams.get('q')?.trim().slice(0, 80) ?? ''
  if (!isLocale(locale) || !q) return NextResponse.json({ titles: [], people: [] })
  const { titles, people } = await catalog().search(q, locale)
  return NextResponse.json({ titles: titles.slice(0, 6), people: people.slice(0, 3) })
}
