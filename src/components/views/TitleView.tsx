import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { type CSSProperties, Fragment } from 'react'

import { Row } from '@/components/Card'
import { Edge } from '@/components/Edge'
import { Footer } from '@/components/Footer'
import { Icon } from '@/components/Icon'
import { Poster } from '@/components/Poster'
import { Rich } from '@/components/Rich'
import { ThemeStyle } from '@/components/ThemeStyle'
import { SoonButton } from '@/components/Toaster'
import { type Locale, intlLocale } from '@/i18n/config'
import { fill, getDictionary } from '@/i18n/dictionaries'
import { catalog, getTitle } from '@/lib/catalog'
import { personHref, titleHref } from '@/lib/catalog/links'
import type { Kind } from '@/lib/catalog/types'
import { titleScale } from '@/lib/text'

export async function titleMetadata(kind: Kind, key: string, locale: Locale): Promise<Metadata> {
  const f = await getTitle(kind, key, locale)
  if (!f) return {}
  return {
    title: f.years ? `${f.title} (${f.years})` : f.title,
    description: f.overview.length > 200 ? `${f.overview.slice(0, 197)}…` : f.overview || undefined,
    alternates: { canonical: titleHref(locale, f), languages: { tr: titleHref('tr', f), en: titleHref('en', f) } },
    openGraph: f.poster?.type === 'image' ? { images: [f.poster.src] } : undefined,
  }
}

// Film and series page (F1): backdrop, poster and details, then facts, cast, crew and similar titles.
// On phones the poster stays behind while the content slides over it (D3). The light flows into the film's colors (G3).
export async function TitleView({ kind, keyParam, locale }: { kind: Kind; keyParam: string; locale: Locale }) {
  const t = getDictionary(locale)
  const f = await getTitle(kind, keyParam, locale)
  if (!f) notFound()
  if (f.key !== keyParam) permanentRedirect(titleHref(locale, f))
  const number = (v: number, digits = 0) => v.toLocaleString(intlLocale(locale), { minimumFractionDigits: digits, maximumFractionDigits: digits })

  return (
    <div className="page film">
      <ThemeStyle theme={f.theme} />
      <div className="back" aria-hidden="true">
        {f.backdrop?.type === 'image' && <Image src={f.backdrop.src} alt="" fill sizes="100vw" preload unoptimized />}
        {f.backdrop?.type === 'drawing' &&
          (f.backdrop.art ? (
            <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice">
              <use href={`#art-${f.backdrop.art}`} width="200" height="300" />
            </svg>
          ) : (
            <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${f.backdrop.palette.tint}, ${f.backdrop.palette.surface} 75%)` }} />
          ))}
      </div>
      <div className="fstage">
        <Poster poster={f.poster} sizes="300px" />
      </div>
      <div className="fbody">
        <div className="wrap">
          <div className={`fhead${f.rating ? '' : ' no-side'}`}>
            <div className="fposter">
              <Poster poster={f.poster} sizes="240px" preload />
            </div>
            <div className="fmain">
              <h1 data-title={f.title} style={{ '--tl': titleScale(f.title) } as CSSProperties}>
                {f.title}
              </h1>
              {f.originalTitle !== f.title && <span className="orig">{f.originalTitle}</span>}
              <span className="meta">
                {f.years}
                {f.makers.length > 0 && (
                  <>
                    {' · '}
                    {f.kind === 'tv' ? t.createdBy : t.directed}{' '}
                    {f.makers.map((m, i) => (
                      <Fragment key={m.key}>
                        {i > 0 && ', '}
                        <Link href={personHref(locale, m)}>{m.name}</Link>
                      </Fragment>
                    ))}
                  </>
                )}
                {f.runtime ? ` · ${f.runtime} ${t.min}` : ''}
              </span>
              {f.tagline && <p className="tagline">{f.tagline}</p>}
              {f.overview && <p className="syn">{f.overview}</p>}
              {f.genres.length > 0 && (
                <div className="gen">
                  {f.genres.map((g) => (
                    <span key={g}>{g}</span>
                  ))}
                </div>
              )}
              <div className="acts">
                <SoonButton className="btn" message={t.actionSoon}>
                  <Icon name="plus" />
                  {t.log}
                </SoonButton>
                <SoonButton className="btn ghost" message={t.actionSoon}>
                  <Icon name="heart" />
                  {t.like}
                </SoonButton>
                <SoonButton className="btn ghost" message={t.actionSoon}>
                  <Icon name="clock" />
                  {t.watchlist}
                </SoonButton>
              </div>
            </div>
            {f.rating && (
              <div className="fside">
                <div className="score">
                  <span>{t.ratingTmdb}</span>
                  <b>{number(f.rating.average, 1)}</b>
                  <span>{fill(t.votes, { n: number(f.rating.count) })}</span>
                </div>
              </div>
            )}
          </div>

          <section className="sec" id="facts">
            <Edge n={41} />
            <div className="sh">
              <h2>{t.facts}</h2>
            </div>
            <div className="notice">
              <p>{f.factCount ? fill(t.factsReady, { n: f.factCount }) : t.factsSoon}</p>
            </div>
          </section>

          {f.cast.length > 0 && (
            <section className="sec">
              <Edge n={43} />
              <div className="sh">
                <h2>{t.cast}</h2>
              </div>
              <div className="people">
                {f.cast.map((c) => (
                  <Link key={`${c.person.key}-${c.role}`} href={personHref(locale, c.person)}>
                    <b>{c.person.name}</b>
                    <span>{c.role}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {f.crew.length > 0 && (
            <section className="sec">
              <Edge n={45} />
              <div className="sh">
                <h2>{t.crew}</h2>
              </div>
              <div className="people">
                {f.crew.map((c) => (
                  <div key={c.role}>
                    <span>{(t.jobs[c.role] ?? c.role).toLocaleUpperCase(intlLocale(locale))}</span>
                    <b>
                      <Rich text={c.text} />
                    </b>
                  </div>
                ))}
              </div>
            </section>
          )}

          {f.awards.length > 0 && (
            <section className="sec">
              <Edge n={47} />
              <div className="sh">
                <h2>{t.awards}</h2>
              </div>
              <div className="awards">
                {f.awards.map((a) => (
                  <div className="award" key={a.k}>
                    <span className="k">{a.k}</span>
                    <span className="big">
                      {a.big}
                      <small>{a.small}</small>
                    </span>
                    <p>
                      <Rich text={a.gist} />
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {f.similar.length > 0 && (
            <section className="sec">
              <Edge n={49} />
              <div className="sh">
                <h2>{t.similar}</h2>
              </div>
              <Row items={f.similar} locale={locale} />
            </section>
          )}
          <Footer t={t} sample={catalog().name === 'sample'} />
        </div>
      </div>
    </div>
  )
}
