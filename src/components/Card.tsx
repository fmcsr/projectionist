import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

import type { Locale } from '@/i18n/config'
import { titleHref } from '@/lib/catalog/links'
import type { TitleSummary } from '@/lib/catalog/types'

import { Poster } from './Poster'

// Afiş kartı: afiş ve altında mono etiket (A3). Üzerine gelince etiket filmin renginde yanar.
// Ekran okuyucu büyük harfli etiketi harf harf okumasın diye ad, yazıldığı gibi aria-label'da.
export function Card({ t, locale, extra }: { t: TitleSummary; locale: Locale; extra?: ReactNode }) {
  return (
    <Link
      className="card"
      href={titleHref(locale, t)}
      aria-label={t.year ? `${t.title} (${t.year})` : t.title}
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
