import Link from 'next/link'

import { Row } from '@/components/Card'
import { Edge } from '@/components/Edge'
import { Footer } from '@/components/Footer'
import { Poster } from '@/components/Poster'
import { Showcase, type Slide } from '@/components/Showcase'
import { Spotlight } from '@/components/Spotlight'
import { Today } from '@/components/Today'
import { type Locale, intlLocale } from '@/i18n/config'
import { type Dictionary, fill, getDictionary } from '@/i18n/dictionaries'
import { catalog } from '@/lib/catalog'
import { titleHref } from '@/lib/catalog/links'
import type { Kind, TitleDetail } from '@/lib/catalog/types'

const metaText = (f: TitleDetail, t: Dictionary) =>
  [f.years, f.makers.length ? `${f.kind === 'tv' ? t.createdBy : t.directed} ${f.makers.map((m) => m.name).join(', ')}` : '', f.runtime ? `${f.runtime} ${t.min}` : '']
    .filter(Boolean)
    .join(' · ')

// Home (S1): rotating showcase, popular, in cinemas or on the air, top rated, genre spotlight.
// Films at /, series at /series, with the same layout.
export async function HomeView({ kind, locale }: { kind: Kind; locale: Locale }) {
  const t = getDictionary(locale)
  const source = catalog()
  const data = await source.home(kind, locale)
  const upper = (s: string) => s.toLocaleUpperCase(intlLocale(locale))
  const score = (v: number) => v.toLocaleString(intlLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const slides: Slide[] = data.featured.map((f) => ({
    id: f.key,
    href: titleHref(locale, f),
    title: f.title,
    meta: metaText(f, t),
    overview: f.overview,
    teaser: f.factCount ? { n: upper(fill(t.nFacts, { n: f.factCount })), text: f.leadFact } : null,
    poster: f.poster,
    glow: [f.theme.c1, f.theme.c2],
    accent: f.theme.sig,
  }))
  const spotlight = data.spotlight.filter((g) => g.items.length > 0)
  const empty = !slides.length && !data.popular.length && !data.fresh.items.length && !data.top.length

  return (
    <div className="page">
      <div className="wrap">
        {/* The page's main heading, for screen readers and search engines; the tabs below show it visually. */}
        <h1 className="vh">{kind === 'movie' ? t.films : t.series}</h1>
        <div className="top">
          <Today locale={locale} />
          <nav className="tabs glass" aria-label={`${t.films} / ${t.series}`}>
            <Link href={`/${locale}`} aria-current={kind === 'movie' ? 'page' : undefined}>
              {t.films}
            </Link>
            <Link href={`/${locale}/series`} aria-current={kind === 'tv' ? 'page' : undefined}>
              {t.series}
            </Link>
          </nav>
        </div>
        {empty && (
          <div className="notice">
            <p>{t.catalogError}</p>
          </div>
        )}
        {slides.length > 0 && (
          <Showcase slides={slides} labels={{ featured: t.featured, kicker: upper(t.featured), log: t.log, watchlist: t.watchlist, soon: t.actionSoon }} />
        )}
        {data.popular.length > 0 && (
          <section className="sec">
            <Edge n={31} />
            <div className="sh">
              <h2>{t.popular}</h2>
            </div>
            <Row items={data.popular} locale={locale} />
          </section>
        )}
        {data.fresh.items.length > 0 && (
          <section className="sec">
            <Edge n={33} />
            <div className="sh">
              <h2>{t[data.fresh.label]}</h2>
            </div>
            <Row items={data.fresh.items} locale={locale} />
          </section>
        )}
        <div className="cols">
          {data.top.length > 0 && (
            <section className="sec">
              <Edge n={35} />
              <div className="sh">
                <h2>{t.top}</h2>
                <small>{upper(source.name === 'tmdb' ? t.topSubTmdb : t.topSubSample)}</small>
              </div>
              <ol className="rank">
                {data.top.map(({ item, score: s }, i) => (
                  <li key={item.key}>
                    <Link href={titleHref(locale, item)}>
                      <span className="n">{i + 1}</span>
                      <Poster poster={item.poster} sizes="46px" />
                      <span className="t">
                        <b>{item.title}</b>
                        <span>{item.year}</span>
                      </span>
                      {s != null && <span className="s">★ {score(s)}</span>}
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {spotlight.length > 0 && (
            <section className="sec">
              <Edge n={37} />
              <div className="sh">
                <h2>{t.spotlight}</h2>
              </div>
              <Spotlight groups={spotlight} locale={locale} label={t.spotlight} />
            </section>
          )}
        </div>
        <Footer t={t} sample={source.name === 'sample'} />
      </div>
    </div>
  )
}
