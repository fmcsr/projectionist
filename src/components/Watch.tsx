'use client'

import Link from 'next/link'
import { Fragment, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react'

import { type Locale, intlLocale } from '@/i18n/config'
import { fill, knewText } from '@/i18n/dictionaries'
import type { Labels } from '@/i18n/labels'
import { titleHref } from '@/lib/catalog/links'
import { refOf } from '@/lib/catalog/snap'
import type { Fact, FactBook, Snap } from '@/lib/catalog/types'
import { type Clock, clockAt, react, setCut, setWatch, setWatchPrefs, useMe } from '@/lib/me'

import { factNote, tc } from './Facts'
import { Icon } from './Icon'
import { openLog } from './LogDialog'
import { Rich } from './Rich'

type L = Labels<'watch'>
type Item = { x: Fact; i: number; at: number }

const never = () => () => {}
// False on the server and while the page hydrates, true from then on.
const useClient = () => useSyncExternalStore(never, () => true, () => false)

// Watch-along: the phone as a second screen. Press Start with the film and each fact appears as its moment comes, in
// the cut you watch; facts still ahead stay hidden, and only the next one's time is shown. The clock is kept as the
// moment it was started, so it keeps time while the phone sleeps or the page reloads. The screen stays awake while it
// runs; "dark room" dims it, and phones that can vibrate buzz with each fact if you ask.
export function Watch({ snap, book, labels, locale }: { snap: Snap; book: FactBook; labels: L; locale: Locale }) {
  const me = useMe()
  const client = useClient()
  const ref = refOf(snap)
  const last = book.cuts[book.cuts.length - 1]
  const clock: Clock = me.watch[ref] ?? { cut: (book.cuts.find((c) => c.id === me.ver[ref]) ?? last).id, base: 0, anchor: 0, playing: false }
  const cut = book.cuts.find((c) => c.id === clock.cut) ?? last
  const end = cut.min * 60
  const [now, setNow] = useState(() => Date.now())
  const [drag, setDrag] = useState<number | null>(null) // the scrubber while it is being moved
  const [shown, setShown] = useState<number[]>([])
  const scrub = useRef<HTMLInputElement>(null)
  const seen = useRef<number | null>(null)

  const live = clockAt(clock, now, end)
  const t = drag ?? live
  const playing = clock.playing && live < end
  const over = t >= end
  const started = playing || t > 0
  const items: Item[] = book.facts
    .map((x, i) => ({ x, i, at: x.at[cut.id] }))
    .filter((f): f is Item => f.at != null)
    .sort((a, b) => a.at - b.at)
  const passed = started ? items.filter((f) => f.at <= t) : []
  const next = items[passed.length]
  const latest = passed[passed.length - 1]
  const earlier = passed.slice(0, -1).reverse()
  const dim = !!me.watchPrefs.dim
  const buzz = !!me.watchPrefs.buzz
  const canBuzz = client && 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches
  const upper = (s: string) => s.toLocaleUpperCase(intlLocale(locale))
  const pct = (s: number) => `${((s / end) * 100).toFixed(3)}%`

  // Every change starts the clock afresh from now: where the film is, whether it plays, and the cut.
  const commit = (base: number, play: boolean, cutId = cut.id) => {
    const at = Date.now()
    setNow(at)
    setDrag(null)
    setWatch(ref, { cut: cutId, base, anchor: at, playing: play })
  }
  const position = () => drag ?? clockAt(clock, Date.now(), end)
  const play = () => commit(over ? 0 : position(), true)
  const pause = () => commit(position(), false)
  const seek = (s: number) => commit(Math.min(end, Math.max(0, s)), playing)
  const nudge = (by: number) => seek(position() + by)
  const toggle = () => (playing ? pause() : play())

  // Ticks while it plays, and catches up as soon as the page is back in view.
  useEffect(() => {
    if (!playing) return
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [playing])

  // Keeps the screen awake while it plays. The browser lets go when the page is hidden, so it asks again on return.
  useEffect(() => {
    if (!playing || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let done = false
    const hold = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then(
        (l) => {
          if (done) l.release().catch(() => {})
          else lock = l
        },
        () => {},
      )
    }
    hold()
    document.addEventListener('visibilitychange', hold)
    return () => {
      done = true
      document.removeEventListener('visibilitychange', hold)
      lock?.release().catch(() => {})
    }
  }, [playing])

  // A fact arriving with the film buzzes the phone if you asked. Not one you reach by moving the clock, nor the one
  // already on screen when the page opens.
  const arrived = useEffectEvent((i: number) => {
    const f = items.find((x) => x.i === i)
    if (f && playing && buzz && t - f.at < 2 && 'vibrate' in navigator) navigator.vibrate(60)
  })
  const latestI = latest?.i ?? -1
  useEffect(() => {
    const before = seen.current
    seen.current = latestI
    if (before !== null && before !== latestI && latestI >= 0) arrived(latestI)
  }, [latestI])

  // The scrubber shows where it is while you move it and sets the clock when you let go.
  const scrubbed = useEffectEvent((v: number) => seek(v))
  useEffect(() => {
    const el = scrub.current
    if (!el) return
    const done = () => scrubbed(Number(el.value))
    el.addEventListener('change', done)
    return () => el.removeEventListener('change', done)
  }, [])

  // Space starts and pauses; the arrow keys move 10 seconds, a minute with Shift. Fields and dialogs keep their keys.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[aria-modal="true"]')) return
    const el = e.target instanceof Element ? e.target : null
    if (el?.closest('input, textarea, select, [contenteditable]')) return
    if (e.key === ' ' && !el?.closest('button, a, summary')) {
      e.preventDefault()
      toggle()
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      nudge((e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 60 : 10))
    }
  })
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e)
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const fact = (f: Item, big: boolean) => (
    <WatchFact
      key={f.i}
      f={f}
      big={big}
      cutId={cut.id}
      book={book}
      factKey={`${ref}#${f.i}`}
      reaction={me.react[`${ref}#${f.i}`]}
      open={shown.includes(f.i)}
      onOpen={() => setShown([...shown, f.i])}
      labels={labels}
      locale={locale}
    />
  )
  return (
    <div className={dim ? 'page watch is-dim' : 'page watch'}>
      <div className="w-in">
        <div className="w-top">
          <Link className="w-x glass" href={titleHref(locale, snap)} aria-label={labels.watchExit}>
            <Icon name="close" />
          </Link>
          <div className="w-t">
            <h1>{snap.title}</h1>
            <p>{upper(`${labels.watchMode} · ${cut.name} · ${fill(labels.watchFactsN, { n: items.length })}`)}</p>
          </div>
        </div>
        <div className="w-opts">
          {book.cuts.length > 1 && (
            <div className="vers glass" role="group" aria-label={labels.whichCut}>
              {book.cuts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={c.id === cut.id}
                  onClick={() => {
                    setCut(ref, c.id)
                    commit(Math.min(position(), c.min * 60), playing, c.id)
                  }}
                >
                  {c.short}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="w-opt" aria-pressed={dim} onClick={() => setWatchPrefs({ ...me.watchPrefs, dim: dim ? undefined : 1 })}>
            <Icon name="moon" />
            {labels.watchDim}
          </button>
          {canBuzz && (
            <button type="button" className="w-opt" aria-pressed={buzz} onClick={() => setWatchPrefs({ ...me.watchPrefs, buzz: buzz ? undefined : 1 })}>
              <Icon name="vibrate" />
              {labels.watchBuzz}
            </button>
          )}
        </div>

        <div className={client ? 'w-clock' : 'w-clock is-wait'}>
          <div className="w-tc" aria-hidden="true">
            {tc(t)}
          </div>
          <p className="w-next">{next ? fill(labels.watchNext, { t: tc(next.at) }) : labels.watchAll}</p>
          <div className="w-track">
            <div className="w-bar" aria-hidden="true">
              <span className="w-fill" style={{ width: pct(t) }} />
              {items.map((f) => (
                <i key={f.i} className={started && f.at <= t ? 'on' : undefined} style={{ left: pct(f.at) }} />
              ))}
            </div>
            <input
              ref={scrub}
              className="w-scrub"
              type="range"
              min={0}
              max={end}
              step={1}
              value={Math.floor(t)}
              aria-label={labels.watchPos}
              aria-valuetext={tc(t)}
              onChange={(e) => setDrag(Number(e.target.value))}
            />
          </div>
          <div className="w-ends" aria-hidden="true">
            <span>{tc(0)}</span>
            <span>{tc(end)}</span>
          </div>
          <button className="btn w-play" type="button" onClick={toggle}>
            <Icon name={playing ? 'pause' : 'play'} />
            {playing ? labels.watchPause : over ? labels.watchAgain : started ? labels.watchResume : labels.watchStart}
          </button>
          <div className="w-skip">
            <button className="btn ghost sm" type="button" aria-label={labels.watchBack60} onClick={() => nudge(-60)}>
              −1:00
            </button>
            <button className="btn ghost sm" type="button" aria-label={labels.watchBack10} onClick={() => nudge(-10)}>
              −0:10
            </button>
            <button className="btn ghost sm" type="button" aria-label={labels.watchFwd10} onClick={() => nudge(10)}>
              +0:10
            </button>
            <button className="btn ghost sm" type="button" aria-label={labels.watchFwd60} onClick={() => nudge(60)}>
              +1:00
            </button>
          </div>
        </div>

        <div className="w-feed">
          {over && (
            <div className="w-end">
              <b>{labels.watchOver}</b>
              <div className="w-end-a">
                <button className="btn" type="button" onClick={() => openLog({ snap, cuts: book.cuts })}>
                  <Icon name="plus" />
                  {labels.log}
                </button>
                <Link className="btn ghost" href={titleHref(locale, snap)}>
                  {labels.watchBackTo}
                </Link>
              </div>
            </div>
          )}
          {latest && fact(latest, true)}
          {earlier.length > 0 && (
            <details className="w-earlier">
              <summary>{fill(labels.watchEarlier, { n: earlier.length })}</summary>
              <div className="w-list">{earlier.map((f) => fact(f, false))}</div>
            </details>
          )}
        </div>
        <p className="w-how">
          {labels.watchHow} <span className="w-keys">{labels.watchKeys}</span>
        </p>
        <p className="vh" aria-live="polite">
          {latest ? `${tc(latest.at)} · ${latest.x.title}` : ''}
        </p>
      </div>
    </div>
  )
}

// A fact in the feed: the newest is large and fades in; the earlier ones fold away below it.
function WatchFact({
  f,
  big,
  cutId,
  book,
  factKey,
  reaction,
  open,
  onOpen,
  labels,
  locale,
}: {
  f: Item
  big: boolean
  cutId: string
  book: FactBook
  factKey: string
  reaction?: 'new' | 'knew'
  open: boolean
  onOpen: () => void
  labels: L
  locale: Locale
}) {
  const { x, at } = f
  const upper = (s: string) => s.toLocaleUpperCase(intlLocale(locale))
  const note = factNote(x, cutId, book, labels)
  return (
    <article className={big ? 'fact w-now' : 'fact'}>
      <div className="fact-k">
        <span className="cat">{tc(at)}</span>
        <span>{x.cat.up}</span>
        {x.disputed && <span>{upper(labels.disputed)}</span>}
        {x.spoiler && <span>{upper(labels.spoiler)}</span>}
      </div>
      <h2>{x.title}</h2>
      {x.spoiler && !open ? (
        <div className="veil">
          <p aria-hidden="true">
            <Rich text={x.body} />
          </p>
          <button className="glass" type="button" onClick={onOpen}>
            {labels.spoilerShow}
          </button>
        </div>
      ) : (
        <p>
          <Rich text={x.body} />
        </p>
      )}
      {note && <p className="note">{note}</p>}
      {big && (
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
      )}
      <div className="fact-a">
        <button className="btn ghost sm" type="button" aria-pressed={reaction === 'new'} onClick={() => react(factKey, 'new')}>
          {labels.newBtn}
        </button>
        <button className="btn ghost sm" type="button" aria-pressed={reaction === 'knew'} onClick={() => react(factKey, 'knew')}>
          {labels.knewBtn}
        </button>
        <span className="knew">{knewText(x.knew, locale)}</span>
      </div>
    </article>
  )
}
