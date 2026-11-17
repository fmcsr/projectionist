'use client'

import Image from 'next/image'
import Link from 'next/link'
import { type CSSProperties, useEffect, useRef, useState } from 'react'

import type { Locale } from '@/i18n/config'
import { refOf } from '@/lib/catalog/snap'
import type { Cut, Poster as PosterData, Snap, TitleDetail } from '@/lib/catalog/types'
import { toggleWatchlist, useMe } from '@/lib/me'
import { titleScale } from '@/lib/text'

import { Icon } from './Icon'
import { openLog } from './LogDialog'
import { Poster } from './Poster'
import { Today } from './Today'

export type Slide = {
  id: string
  href: string
  title: string
  meta: string
  overview: string
  teaser: { n: string; text: string | null } | null
  poster: PosterData | null
  backdrop: TitleDetail['backdrop']
  glow: [string, string]
  accent: string
  snap: Snap
  cuts: Cut[]
}

type Labels = { featured: string; kicker: string; log: string; watchlist: string; inWatchlist: string }

// The title's picture behind the showcase: the TMDB backdrop, or our own drawing in the sample catalog. Jaws has no
// drawing of its own, so its poster's shark rises from the deep on the right, under the swimmer.
function Backdrop({ b, first }: { b: Slide['backdrop']; first: boolean }) {
  if (!b) return null
  if (b.type === 'image') return <Image src={b.src} alt="" fill sizes="100vw" preload={first} unoptimized />
  if (b.art)
    return (
      <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice">
        <use href={`#art-${b.art}`} width="200" height="300" />
      </svg>
    )
  return (
    <>
      <svg className="hero-shark" viewBox="0 0 600 900">
        <use href="#shark" />
      </svg>
      <svg className="hero-swimmer" viewBox="0 0 220 64">
        <use href="#swimmer" />
      </svg>
    </>
  )
}
const backdropColor = (b: Slide['backdrop']) =>
  b?.type === 'drawing' ? (b.art ? b.palette.bg : `linear-gradient(180deg, ${b.palette.tint}, ${b.palette.surface} 75%)`) : '#0d1019'

// Showcase on the home pages (S1) in Apple TV's arrangement: the featured title fills the screen under the header
// and the rail, its poster and text sit at the bottom left, and the dots stay in one place at the bottom.
// It rotates every eight seconds and pauses on hover, on focus or when reduced motion is on. It glows in the
// featured title's colors; the page light stays navy.
export function Showcase({ slides, labels, locale }: { slides: Slide[]; labels: Labels; locale: Locale }) {
  const [i, setI] = useState(0)
  const hold = useRef(false)
  const me = useMe()
  useEffect(() => {
    if (slides.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      if (!hold.current && !document.hidden && !document.querySelector('[aria-modal="true"]')) setI((v) => (v + 1) % slides.length)
    }, 8000)
    return () => clearInterval(timer)
  }, [slides.length])
  const current = slides[i]
  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label={labels.featured}
      style={{ '--s1': current.glow[0], '--s2': current.glow[1] } as CSSProperties}
      onPointerEnter={() => (hold.current = true)}
      onPointerLeave={() => (hold.current = false)}
      onFocus={() => (hold.current = true)}
      onBlur={() => (hold.current = false)}
    >
      <div className="hero-date">
        <Today locale={locale} />
      </div>
      <div className="slides">
        {slides.map((s, k) => (
          <div
            key={s.id}
            className={`slide${k === i ? ' on' : ''}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${k + 1} / ${slides.length}`}
            inert={k !== i}
            style={{ '--acc': s.accent } as CSSProperties}
          >
            <div className="hero-art" aria-hidden="true" style={{ background: backdropColor(s.backdrop) }}>
              <Backdrop b={s.backdrop} first={k === 0} />
            </div>
            <div className="hero-in">
              <Link className="hero-poster" href={s.href} tabIndex={-1} aria-hidden="true">
                <Poster poster={s.poster} sizes="206px" preload={k === 0} />
              </Link>
              <div className="slide-t">
                <span className="k">
                  {labels.kicker} · {k + 1} / {slides.length}
                </span>
                <h2 style={{ '--tl': titleScale(s.title) } as CSSProperties}>
                  <Link href={s.href}>{s.title}</Link>
                </h2>
                <span className="meta">{s.meta}</span>
                {s.overview && <p>{s.overview}</p>}
                {s.teaser && (
                  <span className="teaser">
                    <b>{s.teaser.n}</b>
                    <span>{s.teaser.text}</span>
                  </span>
                )}
                <div className="acts">
                  <button className="btn" type="button" onClick={() => openLog({ snap: s.snap, cuts: s.cuts })}>
                    <Icon name="plus" />
                    {labels.log}
                  </button>
                  <button className="btn ghost" type="button" aria-pressed={!!me.films[refOf(s.snap)]?.wl} onClick={() => toggleWatchlist(s.snap)}>
                    <Icon name="clock" />
                    {me.films[refOf(s.snap)]?.wl ? labels.inWatchlist : labels.watchlist}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="dots">
          {slides.map((x, j) => (
            <button key={x.id} type="button" aria-label={`${labels.featured} ${j + 1}: ${x.title}`} aria-current={j === i} onClick={() => setI(j)} />
          ))}
        </div>
      )}
    </section>
  )
}
