'use client'

import Link from 'next/link'
import { type CSSProperties, useEffect, useRef, useState } from 'react'

import { Av } from '@/components/Av'
import { Card, Row } from '@/components/Card'
import { Edge } from '@/components/Edge'
import { Icon } from '@/components/Icon'
import { MyLists } from '@/components/Lists'
import { PickTitle } from '@/components/LogDialog'
import { Modal } from '@/components/Modal'
import { type Locale, intlLocale } from '@/i18n/config'
import { fill } from '@/i18n/dictionaries'
import type { Labels } from '@/i18n/labels'
import { titleHref } from '@/lib/catalog/links'
import { refOf } from '@/lib/catalog/snap'
import type { Snap } from '@/lib/catalog/types'
import { MAX_FAVS, addFav, archive, likes, removeFav, say, thisYear, useMe, watchedTotal, watchlist } from '@/lib/me'
import { starsText } from '@/lib/text'

// Profile (P3): who you are and your numbers, then your archive as a shelf of film reels, the four favorites you
// pick, your lists, the films you liked and your watchlist. Without a profile (TMDB) it shows only what you logged here.
export function ProfileView({ locale, labels, listLabels }: { locale: Locale; labels: Labels<'profile'>; listLabels: Labels<'lists'> }) {
  const me = useMe()
  const [editing, setEditing] = useState(false)
  const [picking, setPicking] = useState(false)
  // After removing or adding a favorite, focus moves to the control now in its place (the next remove button or an
  // empty slot), or to Edit / Done, instead of falling off the page.
  const favsBox = useRef<HTMLDivElement>(null)
  const favsBtn = useRef<HTMLButtonElement>(null)
  const focusFav = useRef<number | null>(null)
  useEffect(() => {
    if (focusFav.current === null) return
    const controls = favsBox.current?.querySelectorAll<HTMLElement>('.fav-x, .fav-add') ?? []
    ;(controls[Math.min(focusFav.current, controls.length - 1)] ?? favsBtn.current)?.focus()
    focusFav.current = null
  })
  const intl = intlLocale(locale)
  const number = (v: number) => v.toLocaleString(intl)
  const upper = (s: string) => s.toLocaleUpperCase(intl)
  if (!me.ready) return <div className="prof-wait" />

  const p = me.profile
  const name = p?.name ?? labels.you
  const shelf = archive(me)
  const total = Math.max(watchedTotal(me), shelf.length)
  const half = Math.ceil(shelf.length / 2)
  const favs = me.favs.map((ref) => me.films[ref]).filter(Boolean)
  const liked = likes(me)
  const later = watchlist(me)
  const open = MAX_FAVS - favs.length
  const stats: [number, string][] = [
    [total, labels.statFilms],
    [thisYear(me), labels.statYear],
    [me.lists.length, labels.statLists],
    ...(p
      ? ([
          [p.following, labels.statFollowing],
          [p.followers, labels.statFollowers],
        ] as [number, string][])
      : []),
  ]
  const rated = (v: number) => fill(labels.rateAria, { v: v.toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })
  const stars = (r?: number) =>
    r ? (
      <span className="by" aria-hidden="true">
        <span className="stars">{starsText(r)}</span>
      </span>
    ) : undefined

  return (
    <>
      <div className="prof">
        <Av name={name} hue={p?.hue ?? 268} big />
        <div>
          <h1>{name}</h1>
          {p && (
            <span className="k">
              @{p.handle} · {say(p.city, locale)}
            </span>
          )}
          {p && <p>{say(p.bio, locale)}</p>}
        </div>
        <div className="stats">
          {stats.map(([n, l]) => (
            <div className="stat" key={l}>
              <b>{number(n)}</b>
              <span>{l}</span>
            </div>
          ))}
        </div>
      </div>

      <section className="sec">
        <Edge n={31} />
        <div className="sh">
          <h2>{labels.archive}</h2>
          {shelf.length > 0 && <small>{upper(fill(labels.reels, { n: number(total) }))}</small>}
        </div>
        {shelf.length ? (
          <div className="shelf">
            {[shelf.slice(0, half), shelf.slice(half)]
              .filter((row) => row.length)
              .map((row, r) => (
                <ShelfRow key={r} items={row} first={total - (r ? half : 0)} row={r} locale={locale} />
              ))}
          </div>
        ) : (
          <p className="empty">{labels.emptyProfile}</p>
        )}
      </section>

      {/* Favorites: four slots. "Edit" shows a remove button on each and an add slot for each empty place. */}
      <section className="sec">
        <Edge n={33} />
        <div className="sh">
          <h2>{labels.favorites}</h2>
          <button ref={favsBtn} className="sh-btn" type="button" aria-pressed={editing} onClick={() => setEditing(!editing)}>
            {editing ? labels.done : labels.edit}
          </button>
        </div>
        <div ref={favsBox} className="favs">
          {favs.map((f, i) => (
            <div className="fav" key={refOf(f.t)}>
              <Card t={f.t} locale={locale} note={f.r ? rated(f.r) : undefined} extra={stars(f.r)} />
              {editing && (
                <button
                  className="fav-x"
                  type="button"
                  aria-label={fill(labels.removeFav, { film: f.t.title })}
                  onClick={() => {
                    focusFav.current = i
                    removeFav(refOf(f.t))
                  }}
                >
                  <Icon name="close" />
                </button>
              )}
            </div>
          ))}
          {(editing || !favs.length) &&
            Array.from({ length: open }, (_, i) => (
              <button key={i} className="fav-add" type="button" onClick={() => setPicking(true)}>
                <Icon name="plus" />
                <span>{labels.addFav}</span>
              </button>
            ))}
        </div>
      </section>
      {picking && (
        <Modal title={labels.pickFav} closeLabel={labels.close} onClose={() => setPicking(false)}>
          <PickTitle
            locale={locale}
            labels={labels}
            onPick={(p) => {
              focusFav.current = favs.length
              addFav(p.snap)
              setPicking(false)
            }}
          />
        </Modal>
      )}

      <MyLists locale={locale} labels={listLabels} n={35} limit={3} />

      {liked.length > 0 && (
        <section className="sec">
          <Edge n={37} />
          <div className="sh">
            <h2>{labels.likedFilms}</h2>
          </div>
          <div className="row">
            {liked.map((f) => (
              <Card key={refOf(f.t)} t={f.t} locale={locale} note={f.r ? rated(f.r) : undefined} extra={stars(f.r)} />
            ))}
          </div>
        </section>
      )}

      {later.length > 0 && (
        <section className="sec">
          <Edge n={39} />
          <div className="sh">
            <h2>{labels.watchlistShelf}</h2>
          </div>
          <Row items={later} locale={locale} />
        </section>
      )}

      <p className="local-note">{labels.localNote}</p>
    </>
  )
}

// One board of the shelf. A row that fits is centered; a longer one scrolls, and the side with more reels fades out
// instead of cutting a spine at the end of the board. Reels are numbered down from your total, newest first.
function ShelfRow({ items, first, row, locale }: { items: Snap[]; first: number; row: number; locale: Locale }) {
  const board = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState('')
  useEffect(() => {
    const el = board.current
    if (!el) return
    const check = () => {
      const end = el.scrollWidth - el.clientWidth
      setMore(`${el.scrollLeft > 1 ? ' is-more-l' : ''}${el.scrollLeft < end - 1 ? ' is-more-r' : ''}`)
    }
    check()
    const size = new ResizeObserver(check)
    size.observe(el)
    el.addEventListener('scroll', check, { passive: true })
    return () => {
      size.disconnect()
      el.removeEventListener('scroll', check)
    }
  }, [items.length])
  return (
    <div className="shelf-w">
      <div ref={board} className={`shelf-r${more}`}>
        {items.map((t, k) => {
          // A long title with a poster title of its own uses that ("The Two Towers"), so the trilogies stay apart.
          const spine = t.label.length > 18 && t.poster?.type === 'drawing' ? t.poster.drawing.title : t.label
          return (
            <Link
              key={refOf(t)}
              className="spine"
              href={titleHref(locale, t)}
              aria-label={`${t.title} (${t.year})`}
              style={{ '--b': t.colors[0], '--f': t.colors[1], '--a': t.accent ?? t.colors[1], '--h': `${238 + ((k * 7 + row * 5) % 28)}px` } as CSSProperties}
            >
              <span className="n">{first - k}</span>
              <span className={spine.length > 15 ? 't is-long' : 't'}>{spine}</span>
              <span className="y">’{t.year.slice(2, 4)}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
