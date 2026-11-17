import Image from 'next/image'
import type { CSSProperties } from 'react'

import type { Palette, Poster as PosterData } from '@/lib/catalog/types'

const paletteStyle = (p: Palette) =>
  ({
    '--bg': p.bg,
    '--surface': p.surface,
    '--tint': p.tint,
    '--fg': p.fg,
    '--paper': p.paper,
    '--accent': p.accent,
    '--ink': p.ink,
    '--ttl': p.title ?? p.accent,
  }) as CSSProperties

// Poster: the unmodified TMDB image, or our own drawing in the sample catalog. On a story card our drawing takes a
// screen-print finish (silk): grain, a halftone at the bottom and an offset title.
export function Poster({ poster, sizes, preload, silk }: { poster: PosterData | null; sizes?: string; preload?: boolean; silk?: boolean }) {
  if (!poster) return <div className="poster" aria-hidden="true" />
  if (poster.type === 'image')
    return (
      <div className="poster" aria-hidden="true">
        <Image src={poster.src} alt="" fill sizes={sizes ?? '(max-width: 640px) 40vw, 180px'} preload={preload} unoptimized />
      </div>
    )
  const d = poster.drawing
  if (!d.art)
    return (
      <div className="poster mini-poster" style={paletteStyle(d.palette)} aria-hidden="true">
        <div className="mp-water" />
        <svg className="mp-shark" viewBox="0 0 600 900">
          <use href="#shark" />
        </svg>
        <div className="mp-sky">
          <b>{d.title}</b>
        </div>
        <svg className="mp-swimmer" viewBox="0 0 220 64">
          <use href="#swimmer" />
        </svg>
        <p className="mp-billing">ROY SCHEIDER · ROBERT SHAW · RICHARD DREYFUSS</p>
      </div>
    )
  const art = <use href={`#art-${d.art}`} width="200" height="300" />
  return (
    <div className={silk ? 'poster is-silk' : 'poster'} style={paletteStyle(d.palette)} aria-hidden="true">
      <svg className="pz-art" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice">
        {silk ? <g filter="url(#silk)">{art}</g> : art}
      </svg>
      <div className="pz-band">
        <span className={`pz-title${d.wide ? ' is-wide' : ''}`} style={{ '--fs': d.titleSize } as CSSProperties}>
          {d.title}
        </span>
        <span className="pz-sub">{d.sub}</span>
      </div>
      <span className="pz-bill">{d.bill}</span>
      {silk && (
        <>
          <i className="fx-a" />
          <i className="fx-b" />
        </>
      )}
    </div>
  )
}
