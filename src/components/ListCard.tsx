import Link from 'next/link'

import type { Locale } from '@/i18n/config'
import type { ListSummary, Poster as PosterData, TitleSummary } from '@/lib/catalog/types'

import { Av } from './Av'
import { Card } from './Card'
import { Poster } from './Poster'

// A list's card, as on Letterboxd: its first five posters fanned out, the name, who made it and how many titles it
// holds. Empty places show as blank frames.
export function ListCard({ href, name, by, meta, posters }: { href: string; name: string; by: { name: string; hue: number }; meta: string; posters: (PosterData | null)[] }) {
  return (
    <Link className="lc" href={href}>
      <span className="lc-p" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (i < posters.length ? <Poster key={i} poster={posters[i]} sizes="110px" /> : <span key={i} className="poster lc-e" />))}
      </span>
      <span className="lc-t">{name}</span>
      <span className="lc-m">
        <Av name={by.name} hue={by.hue} />
        <span>{meta}</span>
      </span>
    </Link>
  )
}

// "1 title", "6 titles"; Turkish says "6 yapım" for any number.
export const titlesText = (n: number, l: { titlesOne: string; titlesN: string }) => (n === 1 ? l.titlesOne : l.titlesN.replace('{n}', String(n)))

// A member's list as a card: "Zeynep · 6 titles".
export function MemberListCard({ l, locale, labels }: { l: ListSummary; locale: Locale; labels: { titlesOne: string; titlesN: string } }) {
  return (
    <ListCard href={listHref(locale, l.id)} name={l.name} by={l.by} meta={`${l.by.name} · ${titlesText(l.count, labels)}`} posters={l.posters.map((p) => p.poster)} />
  )
}

// A list's titles in a poster grid, numbered when the list is ranked.
export function ListGrid({ items, ranked, locale }: { items: TitleSummary[]; ranked: boolean; locale: Locale }) {
  return (
    <ol className="grid lgrid-t">
      {items.map((t, i) => (
        <li key={`${t.kind}-${t.key}`} className="li">
          {ranked && (
            <span className="li-n" aria-hidden="true">
              {i + 1}
            </span>
          )}
          <Card t={t} locale={locale} />
        </li>
      ))}
    </ol>
  )
}

export const listHref = (locale: Locale, id: string) => `/${locale}/lists/${id}`
