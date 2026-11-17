'use client'

import { useState } from 'react'

import { type Locale, intlLocale } from '@/i18n/config'
import { fill } from '@/i18n/dictionaries'
import type { Labels } from '@/i18n/labels'
import { refOf } from '@/lib/catalog/snap'
import type { Cut, Review, Snap } from '@/lib/catalog/types'
import { byDate, say, toggleReviewLike, useMe } from '@/lib/me'
import { starsText } from '@/lib/text'

import { Av } from './Av'
import { Icon } from './Icon'
import { openLog } from './LogDialog'

// Reviews, as on Letterboxd: a box to write yours (it opens the log dialog at the review), your reviews from your
// diary with a way to edit them, then the members' most liked, which you can like. Spoilers stay blurred until shown.
export function Reviews({ snap, cuts, reviews, labels, locale }: { snap: Snap; cuts: Cut[]; reviews: Review[]; labels: Labels<'reviews'>; locale: Locale }) {
  const me = useMe()
  const ref = refOf(snap)
  const [shown, setShown] = useState<string[]>([])
  const intl = intlLocale(locale)
  const number = (v: number, digits = 0) => v.toLocaleString(intl, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const upper = (s: string) => s.toLocaleUpperCase(intl)
  const stars = (r: number | null | undefined) =>
    r ? (
      <span className="stars" role="img" aria-label={fill(labels.rateAria, { v: number(r, 1) })}>
        {starsText(r)}
      </span>
    ) : null
  const heart = (on: boolean) =>
    on ? (
      <span className="like" role="img" aria-label={labels.liked}>
        ♥
      </span>
    ) : null
  const you = { name: me.profile?.name ?? labels.you, hue: me.profile?.hue ?? 268 }
  const mine = me.diary.filter((d) => d.ref === ref && d.text).sort(byDate)
  const veiled = (id: string, spoiler: boolean, text: string) =>
    spoiler && !shown.includes(id) ? (
      <div className="veil">
        <p aria-hidden="true">{text}</p>
        <button className="glass" type="button" onClick={() => setShown([...shown, id])}>
          {labels.spoilerShow}
        </button>
      </div>
    ) : (
      <p>{text}</p>
    )
  return (
    <div className="revs">
      <button className="rev-new" type="button" onClick={() => openLog({ snap, cuts, focus: 'text' })}>
        <span className="rev-new-i" aria-hidden="true">
          <Icon name="edit" />
        </span>
        <span>{mine.length || reviews.length ? labels.writeReview : labels.firstReview}</span>
      </button>
      {mine.map((d) => (
        <article className="rev is-mine" key={d.id}>
          <Av name={you.name} hue={you.hue} />
          <div>
            <div className="rev-h">
              {labels.you}
              {stars(d.r)}
              {heart(!!d.l)}
              {d.sp && <span className="tag">{upper(labels.spoiler)}</span>}
              <button className="rev-edit" type="button" onClick={() => openLog({ snap, cuts, entry: d })}>
                <Icon name="edit" />
                {labels.edit}
              </button>
            </div>
            <p>{say(d.text, locale)}</p>
            <div className="rm">{new Date(`${d.date}T12:00:00`).toLocaleDateString(intl, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          </div>
        </article>
      ))}
      {reviews.map((r) => {
        const liked = !!me.likedReviews[r.id]
        const n = r.likes + (liked ? 1 : 0)
        return (
          <article className="rev" key={r.id}>
            <Av name={r.by.name} hue={r.by.hue} />
            <div>
              <div className="rev-h">
                {r.by.name}
                {stars(r.rating)}
                {heart(r.liked)}
              </div>
              {veiled(r.id, r.spoiler, r.text)}
              <button className="rev-like" type="button" aria-pressed={liked} aria-label={fill(labels.likeReview, { n: number(n) })} onClick={() => toggleReviewLike(r.id)}>
                <span aria-hidden="true">♥</span> {number(n)}
              </button>
            </div>
          </article>
        )
      })}
    </div>
  )
}
