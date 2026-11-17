'use client'

import { type Locale, intlLocale } from '@/i18n/config'
import { fill } from '@/i18n/dictionaries'
import type { Labels } from '@/i18n/labels'
import { refOf } from '@/lib/catalog/snap'
import type { Cut, Snap } from '@/lib/catalog/types'
import { rate, toggleLike, toggleWatched, toggleWatchlist, useMe } from '@/lib/me'

import { Icon } from './Icon'
import { AddToList } from './Lists'
import { openLog } from './LogDialog'
import { Rate } from './Rate'

// The title page's actions, as on Letterboxd: log it (with a review), rate it in half stars, mark it watched, liked
// or on your watchlist, and add it to your lists. Each mark can be taken back; so can the rating.
export function TitleActions({
  snap,
  cuts,
  labels,
  listLabels,
  locale,
}: {
  snap: Snap
  cuts: Cut[]
  labels: Labels<'actions'>
  listLabels: Labels<'lists'>
  locale: Locale
}) {
  const me = useMe()
  const mine = me.films[refOf(snap)]
  const dec = (v: number) => v.toLocaleString(intlLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return (
    <>
      <div className="acts">
        <button className="btn" type="button" onClick={() => openLog({ snap, cuts })}>
          <Icon name="plus" />
          {labels.log}
        </button>
        <span className="rate-w">
          <Rate
            value={mine?.r ?? 0}
            label={labels.yourRating}
            text={(v) => (v ? fill(labels.rateAria, { v: dec(v) }) : labels.noRating)}
            onChange={(v) => rate(snap, v)}
          />
          {mine?.r ? (
            <button
              className="rate-x"
              type="button"
              aria-label={labels.clearRating}
              title={labels.clearRating}
              onClick={(e) => {
                const stars = e.currentTarget.previousElementSibling as HTMLElement | null
                rate(snap, 0)
                stars?.focus()
              }}
            >
              <Icon name="close" />
            </button>
          ) : null}
        </span>
      </div>
      <div className="toggles" role="group" aria-label={labels.statusL}>
        <button type="button" aria-pressed={!!mine?.w} onClick={() => toggleWatched(snap)}>
          <Icon name="eye" />
          {mine?.w ? labels.seenOn : labels.seen}
        </button>
        <button type="button" aria-pressed={!!mine?.l} onClick={() => toggleLike(snap)}>
          <Icon name="heart" />
          {mine?.l ? labels.liked : labels.like}
        </button>
        <button type="button" aria-pressed={!!mine?.wl} onClick={() => toggleWatchlist(snap)}>
          <Icon name="clock" />
          {mine?.wl ? labels.inWatchlist : labels.watchlist}
        </button>
        <AddToList snap={snap} labels={listLabels} locale={locale} />
      </div>
    </>
  )
}
