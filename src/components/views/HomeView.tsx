import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

import { Row } from '@/components/Card'
import { Edge } from '@/components/Edge'
import { Footer } from '@/components/Footer'
import { Poster } from '@/components/Poster'
import { Showcase, type Slide } from '@/components/Showcase'
import { Spotlight } from '@/components/Spotlight'
import { type Locale, intlLocale } from '@/i18n/config'
import { type Dictionary, fill, getDictionary } from '@/i18n/dictionaries'
import { catalog } from '@/lib/catalog'
import { titleHref } from '@/lib/catalog/links'
import type { HomeData, Kind, TitleDetail, TitleSummary } from '@/lib/catalog/types'

const metaText = (f: TitleDetail, t: Dictionary) =>
  [f.years, f.makers.length ? `${f.kind === 'tv' ? t.createdBy : t.directed} ${f.makers.map((m) => m.name).join(', ')}` : '', f.runtime ? `${f.runtime} ${t.min}` : '']
    .filter(Boolean)
    .join(' · ')

// a, b, a, b, …, then whatever is left of the longer list.
const interleave = <T,>(a: T[], b: T[]) =>
  Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]])
    .flat()
    .filter((x): x is T => x !== undefined)

// The top list as Apple TV's Top Chart: a large outlined number beside each poster.
function Chart({ items, locale, score }: { items: HomeData['top']; locale: Locale; score: (v: number) => string }) {
  return (
    <div className="row chart">
      {items.map(({ item, score: s }, i) => (
        <Link
          key={`${item.kind}-${item.key}`}
          className="chart-i"
          href={titleHref(locale, item)}
          aria-label={`${i + 1}. ${item.title}${item.year ? ` (${item.year})` : ''}`}
          style={item.accent ? ({ '--acc': item.accent } as CSSProperties) : undefined}
        >
          <span className="chart-n" aria-hidden="true">
            {i + 1}
          </span>
          <Poster poster={item.poster} sizes="(max-width: 760px) 50vw, 230px" />
          <span className="lab" aria-hidden="true">
            <b>{item.label}</b>
            <span>{[s != null ? `★ ${score(s)}` : '', item.year].filter(Boolean).join(' · ')}</span>
          </span>
        </Link>
      ))}
    </div>
  )
}

// Home pages (S1) in Apple TV's arrangement: a full-screen showcase, then shelves that run off the right edge.
// The home mixes films and series; the Films and Series pages show one kind each.
export async function HomeView({ kind, locale }: { kind: Kind | 'all'; locale: Locale }) {
  const t = getDictionary(locale)
  const source = catalog()
  const [films, series] = await Promise.all([kind === 'tv' ? null : source.home('movie', locale), kind === 'movie' ? null : source.home('tv', locale)])
  // The kind whose chart and genres the page shows: films on the home page.
  const main = (films ?? series) as HomeData
  const upper = (s: string) => s.toLocaleUpperCase(intlLocale(locale))
  const score = (v: number) => v.toLocaleString(intlLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 })

  const featured = films && series ? interleave(films.featured.slice(0, 3), series.featured.slice(0, 2)) : main.featured
  const slides: Slide[] = featured.map((f) => ({
    id: `${f.kind}-${f.key}`,
    href: titleHref(locale, f),
    title: f.title,
    meta: metaText(f, t),
    overview: f.overview,
    teaser: f.factCount ? { n: upper(fill(t.nFacts, { n: f.factCount })), text: f.leadFact } : null,
    poster: f.poster,
    backdrop: f.backdrop,
    glow: [f.theme.c1, f.theme.c2],
    accent: f.theme.sig,
  }))

  // The shelves, in order; each section head gets the next film-edge code.
  const shelves: { key: string; title: string; small?: string; body: ReactNode }[] = []
  const row = (key: string, title: string, items: TitleSummary[]) => {
    if (items.length) shelves.push({ key, title, body: <Row items={items} locale={locale} /> })
  }
  if (films && series) {
    row('popular-films', t.popularFilms, films.popular)
    row('popular-series', t.popularSeries, series.popular)
  } else row('popular', t.popular, main.popular)
  if (main.top.length)
    shelves.push({
      key: 'top',
      title: t.top,
      small: upper(source.name === 'tmdb' ? t.topSubTmdb : t.topSubSample),
      body: <Chart items={main.top} locale={locale} score={score} />,
    })
  // In cinemas and on the air with TMDB; recently added in the sample catalog, one row when both kinds share it.
  if (films && series && films.fresh.label === series.fresh.label) row('fresh', t[films.fresh.label], interleave(films.fresh.items, series.fresh.items))
  else for (const d of [films, series]) if (d) row(`fresh-${d.fresh.label}`, t[d.fresh.label], d.fresh.items)
  const spotlight = main.spotlight.filter((g) => g.items.length > 0)
  if (spotlight.length) shelves.push({ key: 'spotlight', title: t.spotlight, body: <Spotlight groups={spotlight} locale={locale} label={t.spotlight} /> })

  return (
    <div className="page">
      {/* The page's main heading, for screen readers and search engines; the rail shows where you are. */}
      <h1 className="vh">{kind === 'tv' ? t.series : kind === 'movie' ? t.films : t.homeNav}</h1>
      {slides.length > 0 && (
        <Showcase slides={slides} locale={locale} labels={{ featured: t.featured, kicker: upper(t.featured), log: t.log, watchlist: t.watchlist, soon: t.actionSoon }} />
      )}
      <div className={`home${slides.length ? '' : ' no-hero'}`}>
        {!slides.length && !shelves.length && (
          <div className="notice">
            <p>{t.catalogError}</p>
          </div>
        )}
        {shelves.map((s, i) => (
          <section key={s.key} className="sec">
            <Edge n={31 + 2 * i} />
            <div className="sh">
              <h2>{s.title}</h2>
              {s.small && <small>{s.small}</small>}
            </div>
            {s.body}
          </section>
        ))}
        <Footer t={t} sample={source.name === 'sample'} />
      </div>
    </div>
  )
}
