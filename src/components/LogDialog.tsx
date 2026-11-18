'use client'

import { usePathname } from 'next/navigation'
import { type FormEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'

import { type Locale, intlLocale } from '@/i18n/config'
import { fill } from '@/i18n/dictionaries'
import type { Labels } from '@/i18n/labels'
import { refOf } from '@/lib/catalog/snap'
import type { Cut, Entry, SearchResult, Snap, TitleSummary } from '@/lib/catalog/types'
import { deleteEntry, editEntry, localDate, localTime, log, say, useMe } from '@/lib/me'

import { Icon } from './Icon'
import { Modal } from './Modal'
import { Poster } from './Poster'
import { Rate } from './Rate'
import { toast } from './Toaster'

export type Picked = { snap: Snap; cuts: Cut[] }
// What the dialog opens on: a title (from its page, the showcase), an entry to edit (from the diary or your
// review), or nothing for the search step (the + button). "text" puts the cursor in the review.
export type LogRequest = { snap: Snap; cuts?: Cut[]; entry?: Entry; focus?: 'text' }

export const openLog = (req?: LogRequest) => window.dispatchEvent(new CustomEvent<LogRequest | null>('pj:log', { detail: req ?? null }))

// A title's cuts and what the diary keeps of it.
const fetchTitle = (locale: Locale, t: Pick<Snap, 'kind' | 'key'>, signal?: AbortSignal) =>
  fetch(`/${locale}/me/title?kind=${t.kind}&key=${encodeURIComponent(t.key)}`, { signal }).then((res) => (res.ok ? (res.json() as Promise<Picked>) : null))

// Log dialog: the title first, then the date, the cut you watched, your rating, like, rewatch and review.
// Saving adds a diary entry, marks the title watched and takes it off your watchlist. An entry can be edited or
// deleted here too.
export function LogDialog({ locale, labels }: { locale: Locale; labels: Labels<'log'> }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [req, setReq] = useState<LogRequest | null>(null)
  const [page, setPage] = useState(pathname)
  // Moving to another page closes the dialog.
  if (page !== pathname) {
    setPage(pathname)
    setOpen(false)
  }
  useEffect(() => {
    const onLog = (e: Event) => {
      setReq((e as CustomEvent<LogRequest | null>).detail)
      setOpen(true)
    }
    window.addEventListener('pj:log', onLog)
    return () => window.removeEventListener('pj:log', onLog)
  }, [])
  // An entry opened from the diary does not know its title's cuts; they load first.
  useEffect(() => {
    if (!open || !req || req.cuts) return
    let live = true
    fetchTitle(locale, req.snap)
      .catch(() => null)
      .then((d) => live && setReq((cur) => (cur === req ? { ...req, cuts: d?.cuts ?? [] } : cur)))
    return () => {
      live = false
    }
  }, [open, req, locale])
  if (!open) return null
  const close = () => setOpen(false)
  return (
    <Modal title={req?.entry ? labels.logEdit : req ? labels.logWatched : labels.logTitle} closeLabel={labels.close} onClose={close}>
      {!req ? (
        <PickTitle locale={locale} labels={labels} onPick={setReq} />
      ) : !req.cuts ? (
        <p className="lgf-wait" role="status">
          {labels.loading}
        </p>
      ) : (
        <LogForm
          key={req.entry?.id ?? refOf(req.snap)}
          snap={req.snap}
          cuts={req.cuts}
          entry={req.entry}
          focus={req.focus}
          labels={labels}
          locale={locale}
          onBack={() => setReq(null)}
          onDone={close}
        />
      )}
    </Modal>
  )
}

type PickLabels = Pick<Labels<'log'>, 'logSearch' | 'kindFilm' | 'kindSeries' | 'noResults'>

// Finding a title: suggestions load when typing pauses, Enter takes the first one, picking one fetches its cuts.
// Also used to pick favorites on the profile and titles for a list. Closing it cancels a pick still loading.
export function PickTitle({ locale, labels, onPick }: { locale: Locale; labels: PickLabels; onPick: (t: Picked) => void }) {
  const [value, setValue] = useState('')
  const [found, setFound] = useState<{ q: string; titles: TitleSummary[] } | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const request = useRef<AbortController>(undefined)
  const picking = useRef<AbortController>(undefined)
  useEffect(() => {
    input.current?.focus()
    return () => {
      clearTimeout(timer.current)
      request.current?.abort()
      picking.current?.abort()
    }
  }, [])
  const search = (q: string) => {
    clearTimeout(timer.current)
    request.current?.abort()
    if (!q) return
    timer.current = setTimeout(async () => {
      const controller = new AbortController()
      request.current = controller
      try {
        const res = await fetch(`/${locale}/search/suggest?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        if (res.ok) setFound({ q, titles: ((await res.json()) as SearchResult).titles })
      } catch {
        // Cancelled or failed: no suggestions.
      }
    }, 200)
  }
  const pick = async (t: TitleSummary) => {
    if (busy) return
    setBusy(true)
    const controller = new AbortController()
    picking.current = controller
    try {
      const d = await fetchTitle(locale, t, controller.signal)
      if (d && !controller.signal.aborted) onPick(d)
    } catch {
      // Failed: stay on the list so it can be picked again.
    } finally {
      setBusy(false)
    }
  }
  const q = value.trim()
  const titles = found && found.q === q ? found.titles : null
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && titles?.length) {
      e.preventDefault()
      pick(titles[0])
    }
  }
  return (
    <>
      <label className="field" aria-busy={busy || undefined}>
        <Icon name="search" />
        <span className="vh">{labels.logSearch}</span>
        <input
          ref={input}
          data-autofocus
          type="search"
          value={value}
          placeholder={labels.logSearch}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          onKeyDown={onKeyDown}
          onChange={(e) => {
            setValue(e.target.value)
            search(e.target.value.trim())
          }}
        />
      </label>
      {q && titles && (
        <div className="res">
          {titles.length ? (
            titles.map((t) => (
              <button key={refOf(t)} type="button" disabled={busy} onClick={() => pick(t)}>
                <Poster poster={t.poster} sizes="40px" />
                <span>
                  <b>{t.title}</b>
                  <span>{t.year}</span>
                </span>
                <em>{t.kind === 'tv' ? labels.kindSeries : labels.kindFilm}</em>
              </button>
            ))
          ) : (
            <p className="none" role="status">
              {labels.noResults}
            </p>
          )}
        </div>
      )}
    </>
  )
}

// The entry. A new one starts from what you did before: your rating, your like, your cut; rewatch if you have seen
// it. An edited one starts from the entry.
function LogForm({
  snap,
  cuts,
  entry,
  focus,
  labels,
  locale,
  onBack,
  onDone,
}: {
  snap: Snap
  cuts: Cut[]
  entry?: Entry
  focus?: 'text'
  labels: Labels<'log'>
  locale: Locale
  onBack: () => void
  onDone: () => void
}) {
  const ref = refOf(snap)
  const me = useMe()
  const mine = me.films[ref]
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  // After picking a title in the dialog, focus moves on to the rating (or the review when writing one).
  useEffect(() => form.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus(), [])
  const today = localDate()
  const [date, setDate] = useState(entry?.date ?? today)
  const [cut, setCut] = useState(() => (cuts.find((c) => c.id === (entry?.cut ?? me.ver[ref])) ?? cuts[cuts.length - 1])?.id)
  const [rating, setRating] = useState(entry ? (entry.r ?? 0) : (mine?.r ?? 0))
  const [liked, setLiked] = useState(entry ? !!entry.l : !!mine?.l)
  const [rewatch, setRewatch] = useState(entry ? !!entry.rw : !!mine?.w)
  const [initialText] = useState(() => (entry ? say(entry.text, locale) : ''))
  const [text, setText] = useState(initialText)
  const [spoiler, setSpoiler] = useState(!!entry?.sp)
  const [asking, setAsking] = useState(false)
  const del = useRef<HTMLButtonElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const asked = useRef(false)
  useEffect(() => {
    if (asking) {
      asked.current = true
      cancel.current?.focus()
    } else if (asked.current) del.current?.focus()
  }, [asking])
  const dec = (v: number) => v.toLocaleString(intlLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const multi = cuts.length > 1
  const save = (e: FormEvent) => {
    e.preventDefault()
    const review = text.trim()
    const next = {
      date: date || today,
      tm: entry ? entry.tm : localTime(),
      cut: multi ? cut : undefined,
      r: rating || undefined,
      l: liked ? (1 as const) : undefined,
      rw: rewatch ? (1 as const) : undefined,
      // A note written in both languages (the sample member's) stays so unless it was changed.
      text: review ? (entry?.text && review === initialText.trim() ? entry.text : review) : undefined,
      sp: review && spoiler ? (1 as const) : undefined,
    }
    onDone()
    if (entry) {
      editEntry(entry.id, snap, next)
      toast(labels.updated)
    } else {
      log(snap, next)
      const c = multi ? cuts.find((x) => x.id === cut) : null
      toast(fill(labels.logged, { film: snap.title, cut: c ? `, ${c.name}` : '' }))
    }
  }
  const remove = () => {
    if (!entry) return
    onDone()
    deleteEntry(entry.id)
    toast(labels.deleted)
  }
  return (
    <form ref={form} className="lgf" onSubmit={save}>
      <div className="lgf-film">
        <Poster poster={snap.poster} sizes="72px" />
        <div>
          <b className="lgf-t">{snap.title}</b>
          <span className="meta">{snap.year}</span>
        </div>
      </div>
      <div className="lgf-row">
        <label htmlFor={`${id}-date`}>{labels.date}</label>
        <input id={`${id}-date`} type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
      </div>
      {multi && (
        <div className="lgf-row">
          <span className="lgf-l" id={`${id}-cut`}>
            {labels.cutL}
          </span>
          <div className="vers glass" role="group" aria-labelledby={`${id}-cut`}>
            {cuts.map((c) => (
              <button key={c.id} type="button" aria-pressed={c.id === cut} onClick={() => setCut(c.id)}>
                {c.short}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="lgf-row">
        <span className="lgf-l" aria-hidden="true">
          {labels.ratingL}
        </span>
        <Rate
          value={rating}
          label={labels.ratingL}
          text={(v) => (v ? fill(labels.rateAria, { v: dec(v) }) : labels.noRating)}
          onChange={setRating}
          autoFocus={focus !== 'text'}
        />
      </div>
      <div className="lgf-row">
        <button className="btn ghost sm" type="button" aria-pressed={liked} onClick={() => setLiked(!liked)}>
          <Icon name="heart" />
          {labels.likedL}
        </button>
        <button className="btn ghost sm" type="button" aria-pressed={rewatch} onClick={() => setRewatch(!rewatch)}>
          <span aria-hidden="true">↻</span>
          {labels.rewatchL}
        </button>
      </div>
      <label className="vh" htmlFor={`${id}-text`}>
        {labels.reviewL}
      </label>
      <textarea
        id={`${id}-text`}
        placeholder={labels.reviewPh}
        value={text}
        data-autofocus={focus === 'text' || undefined}
        onChange={(e) => setText(e.target.value)}
      />
      {asking ? (
        <div key="ask" className="lgf-foot" role="alert">
          <span className="lgf-ask">{labels.delAsk}</span>
          <button ref={cancel} className="btn ghost" type="button" onClick={() => setAsking(false)}>
            {labels.cancel}
          </button>
          <button className="btn danger" type="button" onClick={remove}>
            {labels.delConfirm}
          </button>
        </div>
      ) : (
        <div key="foot" className="lgf-foot">
          <button className="btn ghost sm" type="button" aria-pressed={spoiler} disabled={!text.trim()} onClick={() => setSpoiler(!spoiler)}>
            {labels.spoiler}
          </button>
          <span className="lgf-gap" />
          {entry ? (
            <button ref={del} className="btn ghost" type="button" onClick={() => setAsking(true)}>
              {labels.del}
            </button>
          ) : (
            <button className="btn ghost" type="button" onClick={onBack}>
              {labels.back}
            </button>
          )}
          <button className="btn" type="submit">
            {labels.save}
          </button>
        </div>
      )}
    </form>
  )
}
