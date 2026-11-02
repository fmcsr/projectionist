import { notFound } from 'next/navigation'

import { Card } from '@/components/Card'
import { Edge } from '@/components/Edge'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { popularMovies, posterUrl, upperTitle } from '@/lib/tmdb'

// İlk aşamanın ana sayfası: tasarım sistemi ve TMDB bağlantısının çalıştığını gösterir.
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const popular = await popularMovies(locale)

  return (
    <div className="wrap">
      <section className="hero">
        <span className="k">{locale === 'tr' ? 'İLK SÜRÜM · KURULUM' : 'FIRST RELEASE · SETUP'}</span>
        <h1>{t.heroTitle}</h1>
        <p>{t.heroText}</p>
      </section>
      <section className="sec">
        <Edge />
        <div className="sh">
          <h2>{t.popular}</h2>
        </div>
        {popular.ok ? (
          <div className="row">
            {popular.data.results.slice(0, 12).map((m) => (
              <Card key={m.id} title={upperTitle(m, locale)} year={m.release_date?.slice(0, 4) ?? ''} poster={posterUrl(m.poster_path)} />
            ))}
          </div>
        ) : (
          <div className="notice">
            <b>{popular.reason === 'missing-token' ? t.tmdbMissingTitle : t.tmdbError}</b>
            {popular.reason === 'missing-token' && <p>{t.tmdbMissingText}</p>}
          </div>
        )}
      </section>
      <footer className="foot">
        <p>{t.foot1}</p>
        <p>{t.foot2}</p>
      </footer>
    </div>
  )
}
