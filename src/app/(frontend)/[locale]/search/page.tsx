import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Card } from '@/components/Card'
import { Edge } from '@/components/Edge'
import { Footer } from '@/components/Footer'
import { SearchBox } from '@/components/SearchBox'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { catalog } from '@/lib/catalog'
import { personHref } from '@/lib/catalog/links'

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string | string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  return { title: getDictionary(locale).searchTitle, robots: { index: false } }
}

// Search: titles and people. In the sample catalog it also matches without Turkish characters ("eskiya" → Eşkıya).
export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const { q } = await searchParams
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? ''
  const source = catalog()
  const result = query ? await source.search(query, locale) : null

  return (
    <div className="page">
      <div className="wrap">
        <div className="ph">
          <h1>{t.searchTitle}</h1>
          <SearchBox initial={query} label={t.searchPlaceholder} placeholder={t.searchPlaceholder} />
        </div>
        {result && !result.titles.length && !result.people.length && (
          <div className="notice">
            <p>{t.noResults}</p>
          </div>
        )}
        {result && result.titles.length > 0 && (
          <section className="sec">
            <Edge n={51} />
            <div className="sh">
              <h2>{t.titlesFound}</h2>
              <small>{result.titles.length}</small>
            </div>
            <div className="grid">
              {result.titles.map((x) => (
                <Card key={`${x.kind}-${x.key}`} t={x} locale={locale} />
              ))}
            </div>
          </section>
        )}
        {result && result.people.length > 0 && (
          <section className="sec">
            <Edge n={53} />
            <div className="sh">
              <h2>{t.peopleFound}</h2>
              <small>{result.people.length}</small>
            </div>
            <div className="people">
              {result.people.map((p) => (
                <Link key={p.key} href={personHref(locale, p)}>
                  <b>{p.name}</b>
                  {p.known && <span>{p.known}</span>}
                </Link>
              ))}
            </div>
          </section>
        )}
        <Footer t={t} sample={source.name === 'sample'} />
      </div>
    </div>
  )
}
