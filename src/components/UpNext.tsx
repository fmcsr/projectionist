'use client'

import type { Locale } from '@/i18n/config'
import type { Kind } from '@/lib/catalog/types'
import { useMe, watchlist } from '@/lib/me'

import { Row } from './Card'
import { Edge } from './Edge'

// Up next, as on Apple TV: your watchlist on the home pages, the latest addition first. Hidden while it is empty.
export function UpNext({ kind, locale, title, small, n }: { kind: Kind | 'all'; locale: Locale; title: string; small: string; n: number }) {
  const me = useMe()
  const items = watchlist(me).filter((t) => kind === 'all' || t.kind === kind)
  if (!items.length) return null
  return (
    <section className="sec">
      <Edge n={n} />
      <div className="sh">
        <h2>{title}</h2>
        <small>{small}</small>
      </div>
      <Row items={items} locale={locale} />
    </section>
  )
}
