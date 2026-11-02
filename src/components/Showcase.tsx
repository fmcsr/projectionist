'use client'

import Link from 'next/link'
import { type CSSProperties, useEffect, useRef, useState } from 'react'

import type { Poster as PosterData } from '@/lib/catalog/types'
import { titleScale } from '@/lib/text'

import { Icon } from './Icon'
import { Poster } from './Poster'
import { toast } from './Toaster'

export type Slide = {
  id: string
  href: string
  title: string
  meta: string
  overview: string
  teaser: { n: string; text: string | null } | null
  poster: PosterData | null
  glow: [string, string]
  accent: string
}

type Labels = { featured: string; kicker: string; log: string; watchlist: string; soon: string }

// Rotating showcase on the home page (S1). The card glows in the featured title's colors; the page light stays navy.
// It rotates every eight seconds and pauses on hover, on focus or when reduced motion is on.
// Posters and texts are stacked and only the visible one changes. The buttons are fixed at the bottom of the card;
// the dots sit outside the card, right below it, and each stays in place.
export function Showcase({ slides, labels }: { slides: Slide[]; labels: Labels }) {
  const [i, setI] = useState(0)
  const hold = useRef(false)
  useEffect(() => {
    if (slides.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      if (!hold.current && !document.hidden) setI((v) => (v + 1) % slides.length)
    }, 8000)
    return () => clearInterval(timer)
  }, [slides.length])
  const current = slides[i]
  return (
    <section
      className="showcase"
      aria-roledescription="carousel"
      aria-label={labels.featured}
      onPointerEnter={() => (hold.current = true)}
      onPointerLeave={() => (hold.current = false)}
      onFocus={() => (hold.current = true)}
      onBlur={() => (hold.current = false)}
    >
      <div className="show" style={{ '--s1': current.glow[0], '--s2': current.glow[1] } as CSSProperties}>
        <div className="show-art">
          {slides.map((s, k) => (
            <Link key={s.id} href={s.href} className={k === i ? 'on' : undefined} tabIndex={-1} aria-hidden="true">
              <Poster poster={s.poster} sizes="250px" preload={k === 0} />
            </Link>
          ))}
        </div>
        <div className="show-text">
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
            </div>
          ))}
        </div>
        <div className="show-bar">
          <div className="acts">
            <button className="btn" type="button" onClick={() => toast(labels.soon)}>
              <Icon name="plus" />
              {labels.log}
            </button>
            <button className="btn ghost" type="button" onClick={() => toast(labels.soon)}>
              <Icon name="clock" />
              {labels.watchlist}
            </button>
          </div>
        </div>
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
