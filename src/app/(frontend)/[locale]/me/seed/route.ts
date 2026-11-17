import { NextResponse } from 'next/server'

import { isLocale } from '@/i18n/config'
import { catalog } from '@/lib/catalog'

// A first visit's diary and profile (src/lib/me.ts fetches it once and keeps it in the browser).
export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) return NextResponse.json(null, { status: 404 })
  return NextResponse.json(await catalog().seed(locale))
}
