'use client'

import { type CSSProperties, Fragment, useState } from 'react'

import { type Locale, intlLocale } from '@/i18n/config'
import { fill, knewText } from '@/i18n/dictionaries'
import type { Labels } from '@/i18n/labels'
import { refOf } from '@/lib/catalog/snap'
import type { Fact, FactBook, Snap } from '@/lib/catalog/types'
import { react, setCut, useMe } from '@/lib/me'

import { Icon } from './Icon'
import { Modal } from './Modal'
import { Poster } from './Poster'
import { Reel } from './Reel'
import { Rich } from './Rich'

const pad = (n: number) => String(n).padStart(2, '0')
// Timecode, "01:42:07", and a runtime in the same form, "2:04:00".
export const tc = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(Math.floor(s % 60))}`
const runtime = (min: number) => `${Math.floor(min / 60)}:${pad(min % 60)}:00`

type NoteLabels = Pick<Labels<'facts'>, 'diffInCut' | 'notInCut' | 'allCuts' | 'onlyIn'>
// How a fact stands in the cut you watch: told differently (and how), missing, or in which cuts it holds.
export function factNote(x: Fact, cutId: string, book: FactBook, labels: NoteLabels) {
  if (!x.holds.includes(cutId)) return x.at[cutId] != null ? `${labels.diffInCut}${x.note[cutId] ? `: ${x.note[cutId]}` : ''}` : labels.notInCut
  if (book.cuts.length < 2) return null
  const shortOf = (id: string) => book.cuts.find((c) => c.id === id)?.short ?? id
  return x.holds.length === book.cuts.length ? labels.allCuts : fill(labels.onlyIn, { list: x.holds.map(shortOf).join(' · ') })
}

// Facts (T3): pick the cut you are watching, see where each fact falls in its runtime, jump to one, react to it,
// share it as a story card. A fact told differently in this cut says how; one the cut lacks fades back.
export function Facts({ snap, book, labels, locale }: { snap: Snap; book: FactBook; labels: Labels<'facts'>; locale: Locale }) {
  const me = useMe()
  const ref = refOf(snap)
  const cut = book.cuts.find((c) => c.id === me.ver[ref]) ?? book.cuts[book.cuts.length - 1]
  const [shown, setShown] = useState<number[]>([])
  const [share, setShare] = useState<number | null>(null)
  const multi = book.cuts.length > 1
  const marks = book.facts.flatMap((x, i) => (x.at[cut.id] != null ? [{ s: x.at[cut.id], i }] : []))
  const pct = (s: number) => `${((s / (cut.min * 60)) * 100).toFixed(2)}%`
  const summary = fill(labels.factsOverview, { n: marks.length, t: runtime(cut.min) })
  const upper = (s: string) => s.toLocaleUpperCase(intlLocale(locale))
  const jump = (i: number) => {
    const el = document.getElementById(`fact-${i}`)
    if (!el) return
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    el.focus({ preventScroll: true })
  }
  const note = (x: Fact) => factNote(x, cut.id, book, labels)
  const sharing = share === null ? null : book.facts[share]

  return (
    <>
      {multi && (
        <div className="ftop">
          <div className="vers glass" role="group" aria-label={labels.whichCut}>
            {book.cuts.map((c) => (
              <button key={c.id} type="button" aria-pressed={c.id === cut.id} onClick={() => setCut(ref, c.id)}>
                {c.short} · {c.year}
              </button>
            ))}
          </div>
          <span className="k" aria-hidden="true">
            {upper(labels.whichCut)}
          </span>
        </div>
      )}
      <div className="overview">
        <div className="tl">
          <span className="tl-bar">
            {marks.map(({ s, i }) => (
              <Fragment key={i}>
                <button type="button" style={{ left: pct(s) }} aria-label={`${tc(s)} · ${book.facts[i].title}`} onClick={() => jump(i)} />
                <i style={{ left: pct(s) }} />
              </Fragment>
            ))}
          </span>
          <span className="tl-t">
            <span>00:00:00</span>
            <span>{summary}</span>
          </span>
        </div>
      </div>
      <div className="facts">
        {book.facts.map((x, i) => {
          const at = x.at[cut.id]
          const absent = at == null
          const key = `${ref}#${i}`
          const said = note(x)
          return (
            <article key={i} id={`fact-${i}`} tabIndex={-1} className={absent ? 'fact is-absent' : 'fact'}>
              {!absent && (
                <div className="tl" aria-hidden="true">
                  <span className="tl-bar">
                    <span className="tl-fill" style={{ width: pct(at) }} />
                    {marks.map((m) => (
                      <i key={m.i} className={m.i === i ? 'on' : undefined} style={{ left: pct(m.s) }} />
                    ))}
                  </span>
                  <span className="tl-t">
                    <b>{tc(at)}</b>
                    <span>{summary}</span>
                  </span>
                </div>
              )}
              <div className="fact-k">
                <span className="cat">{x.cat.up}</span>
                <span>{x.slug}</span>
                {x.disputed && <span>{upper(labels.disputed)}</span>}
                {x.spoiler && <span>{upper(labels.spoiler)}</span>}
              </div>
              <h3>
                {!absent && <span className="vh">{tc(at)} · </span>}
                {x.title}
              </h3>
              {x.spoiler && !shown.includes(i) ? (
                <div className="veil">
                  <p aria-hidden="true">
                    <Rich text={x.body} />
                  </p>
                  <button className="glass" type="button" onClick={() => setShown([...shown, i])}>
                    {labels.spoilerShow}
                  </button>
                </div>
              ) : (
                <p>
                  <Rich text={x.body} />
                </p>
              )}
              {said && <p className="note">{said}</p>}
              <p className="src">
                {labels.sources}:{' '}
                {x.sources.map(([name, url], k) => (
                  <Fragment key={url}>
                    {k > 0 && ' · '}
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {name}
                    </a>
                  </Fragment>
                ))}
              </p>
              <div className="fact-a">
                <button className="btn ghost sm" type="button" aria-pressed={me.react[key] === 'new'} onClick={() => react(key, 'new')}>
                  {labels.newBtn}
                </button>
                <button className="btn ghost sm" type="button" aria-pressed={me.react[key] === 'knew'} onClick={() => react(key, 'knew')}>
                  {labels.knewBtn}
                </button>
                <button className="btn ghost sm" type="button" onClick={() => setShare(i)}>
                  <Icon name="share" />
                  {labels.share}
                </button>
                <span className="knew">{knewText(x.knew, locale)}</span>
              </div>
            </article>
          )
        })}
      </div>
      {sharing && (
        <StoryCard snap={snap} fact={sharing} at={sharing.at[cut.id] ?? Object.values(sharing.at)[0]} labels={labels} onClose={() => setShare(null)} />
      )}
    </>
  )
}

// Share: a 9:16 story card with our own drawing in a screen-print finish. Downloading it arrives in phase five.
function StoryCard({ snap, fact, at, labels, onClose }: { snap: Snap; fact: Fact; at: number; labels: Labels<'facts'>; onClose: () => void }) {
  const body = fact.body.replace(/<[^>]+>/g, '')
  const text = body.length > 190 ? `${body.slice(0, 186).replace(/\s+\S*$/, '')}…` : body
  return (
    <Modal title={labels.storyTitle} closeLabel={labels.close} onClose={onClose}>
      <div className="story">
        <div className="card9" style={{ '--bg': snap.colors[0], '--fg': snap.colors[1], '--accent': snap.accent ?? snap.colors[1] } as CSSProperties}>
          <Poster poster={snap.poster} sizes="320px" silk />
          <div className="c9-top">
            <Reel />
            <span>PROJECTIONIST</span>
          </div>
          <div className="c9-b">
            <small>
              {snap.label} · {tc(at)}
            </small>
            <b>{fact.title}</b>
            <p>{text}</p>
          </div>
        </div>
        <p className="story-note">{labels.storyNote}</p>
      </div>
    </Modal>
  )
}
