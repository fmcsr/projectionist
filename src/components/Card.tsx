import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

import type { Locale } from '@/i18n/config'
import { titleHref } from '@/lib/catalog/links'
import type { TitleSummary } from '@/lib/catalog/types'

import { Poster } from './Poster'

// Poster card: the poster with a mono label under it (A3). On hover the label lights up in the film's color.
// The title as written goes in aria-label, so screen readers do not spell out the uppercase label.
export function Card({ t, locale, extra, note }: { t: TitleSummary; locale: Locale; extra?: ReactNode; note?: string }) {
  return (
    <Link
      className="card"
      href={titleHref(locale, t)}
      aria-label={[t.year ? `${t.title} (${t.year})` : t.title, note].filter(Boolean).join(' · ')}
      style={t.accent ? ({ '--acc': t.accent } as CSSProperties) : undefined}
    >
      <Poster poster={t.poster} />
      <span className="lab">
        <b>{t.label}</b>
        <span>{t.year}</span>
      </span>
      {extra}
    </Link>
  )
}

export function Row({ items, locale }: { items: TitleSummary[]; locale: Locale }) {
  return (
    <div className="row">
      {items.map((t) => (
        <Card key={`${t.kind}-${t.key}`} t={t} locale={locale} />
      ))}
    </div>
  )
}
