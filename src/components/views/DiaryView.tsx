'use client'

import Link from 'next/link'
import { type CSSProperties, Fragment } from 'react'

import { Icon } from '@/components/Icon'
import { openLog } from '@/components/LogDialog'
import { Poster } from '@/components/Poster'
import { type Locale, intlLocale } from '@/i18n/config'
import { fill } from '@/i18n/dictionaries'
import type { Labels } from '@/i18n/labels'
import { titleHref } from '@/lib/catalog/links'
import type { Entry, Snap } from '@/lib/catalog/types'
import { type Me, type View, byDate, localDate, say, setCal, setView, useMe } from '@/lib/me'
import { starsText } from '@/lib/text'

type Line = Entry & { t: Snap }
type Props = { locale: Locale; labels: Labels<'diary'>; cutNames: Record<string, Record<string, string>> }

const pad = (n: number) => String(n).padStart(2, '0')
const dateOf = (iso: string) => new Date(`${iso}T12:00:00`)

// Your diary in three views: a projectionist's log book (by month, with the cut you watched), a table, a calendar.
export function DiaryView({ locale, labels, cutNames }: Props) {
  const me = useMe()
  const list: Line[] = me.diary
    .filter((d) => me.films[d.ref])
    .sort(byDate)
    .map((d) => ({ ...d, t: me.films[d.ref].t }))
  const views: [View, string][] = [
    ['log', labels.viewLog],
    ['table', labels.viewTable],
    ['cal', labels.viewCal],
  ]
  const intl = intlLocale(locale)
  const rated = (v: number) => fill(labels.rateAria, { v: v.toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })
  // What a screen reader says for an entry: the date, the title, then what the line shows.
  const spoken = (d: Line) =>
    [
      dateOf(d.date).toLocaleDateString(intl, { day: 'numeric', month: 'long', year: 'numeric' }),
      `${d.t.title} (${d.t.year})`,
      d.r ? rated(d.r) : '',
      d.l ? labels.likedT : '',
      d.rw ? labels.rewatchT : '',
      say(d.text, locale),
    ]
      .filter(Boolean)
      .join(' · ')
  const shared = { list, locale, labels, spoken }
  return (
    <>
      <div className="dh">
        <h1>{labels.diary}</h1>
        <div className="views glass" role="group" aria-label={labels.diary}>
          {views.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={me.view === k} onClick={() => setView(k)}>
              {l}
            </button>
          ))}
        </div>
      </div>
      {!me.ready ? null : !list.length ? (
        <p className="empty">{labels.emptyDiary}</p>
      ) : me.view === 'table' ? (
        <Table {...shared} />
      ) : me.view === 'cal' ? (
        <Calendar {...shared} me={me} />
      ) : (
        <LogBook {...shared} cutNames={cutNames} />
      )}
    </>
  )
}

type Part = { list: Line[]; locale: Locale; labels: Labels<'diary'>; spoken: (d: Line) => string }

// Each line opens its title; the pencil beside it edits or deletes the entry.
function EditButton({ d, labels }: { d: Line; labels: Labels<'diary'> }) {
  return (
    <button className="ed" type="button" aria-label={fill(labels.editEntry, { film: d.t.title })} title={fill(labels.editEntry, { film: d.t.title })} onClick={() => openLog({ snap: d.t, entry: d })}>
      <Icon name="edit" />
    </button>
  )
}

const months = (locale: Locale, month: 'long' | 'short') =>
  Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(intlLocale(locale), { month }).format(new Date(2026, m, 1)).replace('.', ''))

// The log book: a month's reel opens with a film-edge line; each entry shows its date, time, title, the cut you
// watched (the theatrical cut unless you picked another), your rating, like, rewatch, facts and note.
function LogBook({ list, locale, labels, spoken, cutNames }: Part & { cutNames: Props['cutNames'] }) {
  const names = months(locale, 'long')
  const upper = (s: string) => s.toLocaleUpperCase(intlLocale(locale))
  return (
    <div className="log">
      <div className="log-h" aria-hidden="true">
        <span>{labels.hDate}</span>
        <span>{labels.hTime}</span>
        <span>{labels.hFilm}</span>
        <span>{labels.hCut}</span>
        <span>{labels.hRating}</span>
        <span>{labels.hNotes}</span>
      </div>
      {list.map((d, i) => {
        const month = d.date.slice(0, 7)
        const first = i === 0 || list[i - 1].date.slice(0, 7) !== month
        const cut = (d.cut && cutNames[d.ref]?.[d.cut]) || (d.t.kind === 'movie' ? labels.theatrical : '—')
        const extra = [d.l ? '♥' : '', d.rw ? '↻' : '', d.t.facts ? fill(labels.factsN, { n: d.t.facts }) : ''].filter(Boolean).join(' · ')
        const note = say(d.text, locale)
        return (
          <Fragment key={d.id}>
            {first && (
              <p className="edge" aria-hidden="true">
                <span>PROJECTIONIST 5219</span>
                <span>
                  ▸ {upper(names[Number(month.slice(5)) - 1])} {month.slice(0, 4)}
                </span>
                <span>
                  ● {labels.reel} {month.slice(5)}
                </span>
              </p>
            )}
            <div className="lg" style={{ '--a': d.t.accent ?? d.t.colors[1] } as CSSProperties}>
              <span className="d" aria-hidden="true">
                {d.date.slice(8)}.{d.date.slice(5, 7)}
              </span>
              <span className="tm" aria-hidden="true">
                {d.tm ?? '—'}
              </span>
              <Link className="f" href={titleHref(locale, d.t)} aria-label={spoken(d)}>
                {d.t.label}
                <i>{d.t.year}</i>
              </Link>
              <span className="c" aria-hidden="true">
                {upper(cut)}
              </span>
              <span className="r" aria-hidden="true">
                {starsText(d.r)}
              </span>
              <span className="nt" aria-hidden="true">
                {extra}
              </span>
              <EditButton d={d} labels={labels} />
              {note && (
                <span className="note" aria-hidden="true">
                  {note}
                </span>
              )}
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}

// The table: a month's first entry names the month; the last three columns are like, rewatch and review.
function Table({ list, locale, labels, spoken }: Part) {
  const short = months(locale, 'short')
  const upper = (s: string) => s.toLocaleUpperCase(intlLocale(locale))
  return (
    <div className="tbl">
      <div className="tbl-h" aria-hidden="true">
        <span>{labels.hMonth}</span>
        <span>{labels.hDay}</span>
        <span />
        <span>{labels.hFilm}</span>
        <span>{labels.hYear}</span>
        <span>{labels.hRating}</span>
        <span>♥</span>
        <span>↻</span>
        <span>≡</span>
      </div>
      {list.map((d, i) => {
        const month = d.date.slice(0, 7)
        const first = i === 0 || list[i - 1].date.slice(0, 7) !== month
        const marks: [unknown, string, string][] = [
          [d.l, '♥', labels.likedT],
          [d.rw, '↻', labels.rewatchT],
          [d.text, '≡', labels.reviewT],
        ]
        return (
          <div key={d.id} className="tbl-r">
            <span className="m" aria-hidden="true">
              {first ? upper(short[Number(month.slice(5)) - 1]) : ''}
            </span>
            <span className="d" aria-hidden="true">
              {Number(d.date.slice(8))}
            </span>
            <div aria-hidden="true">
              <Poster poster={d.t.poster} sizes="44px" />
            </div>
            <Link className="t" href={titleHref(locale, d.t)} aria-label={spoken(d)}>
              {d.t.title}
            </Link>
            <span className="y" aria-hidden="true">
              {d.t.year}
            </span>
            <span className="stars" aria-hidden="true">
              {starsText(d.r)}
            </span>
            {marks.map(([on, mark, title]) => (
              <span key={mark} className={on ? 'i on' : 'i'} title={on ? title : undefined} aria-hidden="true">
                {mark}
              </span>
            ))}
            <EditButton d={d} labels={labels} />
          </div>
        )
      })}
    </div>
  )
}

// The calendar: a month from Monday, each watched day showing the poster of its latest entry and your rating.
// It opens on the month of your latest entry.
function Calendar({ list, locale, labels, spoken, me }: Part & { me: Me }) {
  const intl = intlLocale(locale)
  const ym = me.cal || list[0]?.date.slice(0, 7) || localDate().slice(0, 7)
  const [y, m] = ym.split('-').map(Number)
  const days = new Date(y, m, 0).getDate()
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7
  const before = new Date(y, m - 1, 0).getDate()
  const tail = (7 - ((lead + days) % 7)) % 7
  const today = localDate()
  const byDay = new Map<number, Line>()
  for (const d of list) if (d.date.startsWith(ym) && !byDay.has(Number(d.date.slice(8)))) byDay.set(Number(d.date.slice(8)), d)
  // 5 October 2026 is a Monday.
  const week = Array.from({ length: 7 }, (_, k) =>
    new Intl.DateTimeFormat(intl, { weekday: 'short' })
      .format(new Date(2026, 9, 5 + k))
      .replace('.', '')
      .toLocaleUpperCase(intl),
  )
  const move = (n: number) => {
    const d = new Date(y, m - 1 + n, 1)
    setCal(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`)
  }
  return (
    <>
      <div className="calh">
        <b aria-live="polite">{new Date(y, m - 1, 1).toLocaleDateString(intl, { month: 'long', year: 'numeric' })}</b>
        <button className="glass" type="button" aria-label={labels.prevMonth} onClick={() => move(-1)}>
          <Icon name="left" />
        </button>
        <button className="glass" type="button" aria-label={labels.nextMonth} onClick={() => move(1)}>
          <Icon name="right" />
        </button>
      </div>
      <div className="cal">
        {week.map((w) => (
          <span key={w} className="cal-h" aria-hidden="true">
            {w}
          </span>
        ))}
        {Array.from({ length: lead }, (_, k) => (
          <div key={`b${k}`} className="day out" aria-hidden="true">
            <span>{before - lead + k + 1}</span>
          </div>
        ))}
        {Array.from({ length: days }, (_, k) => {
          const n = k + 1
          const d = byDay.get(n)
          const now = `${ym}-${pad(n)}` === today ? ' today' : ''
          return d ? (
            <Link key={n} className={`day has${now}`} href={titleHref(locale, d.t)} aria-label={spoken(d)}>
              <Poster poster={d.t.poster} sizes="120px" />
              <span>{n}</span>
              <b className="dr">{starsText(d.r)}</b>
            </Link>
          ) : (
            <div key={n} className={`day${now}`}>
              <span>{n}</span>
            </div>
          )
        })}
        {Array.from({ length: tail }, (_, k) => (
          <div key={`a${k}`} className="day out" aria-hidden="true">
            <span>{k + 1}</span>
          </div>
        ))}
      </div>
    </>
  )
}
