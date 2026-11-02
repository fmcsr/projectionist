import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound, permanentRedirect } from 'next/navigation'

import { Card } from '@/components/Card'
import { Edge } from '@/components/Edge'
import { Footer } from '@/components/Footer'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { catalog, getPerson } from '@/lib/catalog'
import { personHref } from '@/lib/catalog/links'

type Props = { params: Promise<{ locale: string; key: string }> }

// Nothing is prerendered: each URL is rendered on first request and cached for as long as the TMDB data stays fresh.
export const generateStaticParams = () => []

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, key } = await params
  if (!isLocale(locale)) return {}
  const p = await getPerson(key, locale)
  if (!p) return {}
  return {
    title: p.name,
    description: p.bio.length > 200 ? `${p.bio.slice(0, 197)}…` : p.bio || undefined,
    alternates: { canonical: personHref(locale, p), languages: { tr: personHref('tr', p), en: personHref('en', p) } },
  }
}

// Person page: photo and biography (with TMDB) and the titles they are credited on.
export default async function PersonPage({ params }: Props) {
  const { locale, key } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const p = await getPerson(key, locale)
  if (!p) notFound()
  if (p.key !== key) permanentRedirect(personHref(locale, p))

  return (
    <div className="page">
      <div className="wrap">
        <div className={`person${p.image ? '' : ' no-photo'}`}>
          {p.image && (
            <div className="photo">
              <Image src={p.image} alt="" fill sizes="200px" preload unoptimized />
            </div>
          )}
          <div>
            <h1 data-title={p.name}>{p.name}</h1>
            {p.bio && <p>{p.bio}</p>}
          </div>
        </div>
        {p.known.length > 0 && (
          <section className="sec">
            <Edge n={55} />
            <div className="sh">
              <h2>{t.knownFor}</h2>
              <small>{p.known.length}</small>
            </div>
            <div className="grid">
              {p.known.map((x) => (
                <Card key={`${x.kind}-${x.key}`} t={x} locale={locale} />
              ))}
            </div>
          </section>
        )}
        <Footer t={t} sample={catalog().name === 'sample'} />
      </div>
    </div>
  )
}
