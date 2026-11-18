'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useEffect, useId, useRef, useState } from 'react'

import { type Locale, intlLocale } from '@/i18n/config'
import { fill } from '@/i18n/dictionaries'
import type { Labels } from '@/i18n/labels'
import { refOf } from '@/lib/catalog/snap'
import type { ListSummary, MyList, Snap } from '@/lib/catalog/types'
import { type Me, createList, deleteList, moveInList, myLists, say, toggleInList, toggleListLike, updateList, useMe } from '@/lib/me'

import { Av } from './Av'
import { Edge } from './Edge'
import { Icon } from './Icon'
import { ListCard, ListGrid, MemberListCard, listHref, titlesText } from './ListCard'
import { PickTitle } from './LogDialog'
import { Modal } from './Modal'
import { Poster } from './Poster'
import { toast } from './Toaster'

type LL = Labels<'lists'>

// The titles of one of your lists, drawn from what the browser keeps of them.
const titlesOf = (me: Me, l: MyList) => l.items.map((r) => me.films[r]?.t).filter((t): t is Snap => !!t)
const youOf = (me: Me, labels: LL) => ({ name: me.profile?.name ?? labels.you, hue: me.profile?.hue ?? 268 })

function MyListCard({ me, l, locale, labels }: { me: Me; l: MyList; locale: Locale; labels: LL }) {
  const titles = titlesOf(me, l)
  return (
    <ListCard
      href={listHref(locale, l.id)}
      name={say(l.name, locale) || labels.untitled}
      by={youOf(me, labels)}
      meta={`${labels.you} · ${titlesText(titles.length, labels)}`}
      posters={titles.slice(0, 5).map((t) => t.poster)}
    />
  )
}

// "Add to list" on a title page: your lists with a tick where the title already is, and a box to start a new list
// with it. The count on the button says how many of your lists hold the title.
export function AddToList({ snap, labels, locale }: { snap: Snap; labels: LL; locale: Locale }) {
  const me = useMe()
  const [open, setOpen] = useState(false)
  const ref = refOf(snap)
  const n = me.lists.filter((l) => l.items.includes(ref)).length
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Icon name="list" />
        {n === 1 ? labels.inList : n ? fill(labels.inLists, { n }) : labels.addToList}
      </button>
      {open && <AddToListDialog snap={snap} labels={labels} locale={locale} onClose={() => setOpen(false)} />}
    </>
  )
}

function AddToListDialog({ snap, labels, locale, onClose }: { snap: Snap; labels: LL; locale: Locale; onClose: () => void }) {
  const me = useMe()
  const ref = refOf(snap)
  const id = useId()
  const [name, setName] = useState('')
  const field = useRef<HTMLInputElement>(null)
  // Newest first by when they were made, so a list does not jump while you tick it.
  const lists = [...me.lists].sort((a, b) => b.created - a.created)
  const create = (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    createList({ name: n }, snap)
    setName('')
    // The button goes disabled with the name cleared; focus stays in the field for another list.
    field.current?.focus()
  }
  return (
    <Modal title={labels.addToList} closeLabel={labels.close} onClose={onClose}>
      {lists.length ? (
        <div className="ltl" role="group" aria-label={labels.yourLists}>
          {lists.map((l, i) => {
            const on = l.items.includes(ref)
            return (
              <button
                key={l.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                className="ltl-i"
                data-autofocus={i === 0 || undefined}
                onClick={() => toggleInList(l.id, snap)}
              >
                <span className="ltl-c" aria-hidden="true">
                  {on && <Icon name="check" />}
                </span>
                <span className="ltl-n">{say(l.name, locale) || labels.untitled}</span>
                <small>{titlesText(l.items.length, labels)}</small>
              </button>
            )
          })}
        </div>
      ) : (
        <p className="ltl-none">{labels.noListsHere}</p>
      )}
      <form className="ltl-new" onSubmit={create}>
        <label className="vh" htmlFor={id}>
          {labels.newList}
        </label>
        <input
          ref={field}
          id={id}
          className="inp"
          type="text"
          value={name}
          placeholder={labels.newList}
          autoComplete="off"
          data-autofocus={!lists.length || undefined}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn sm" type="submit" disabled={!name.trim()}>
          <Icon name="plus" />
          {labels.create}
        </button>
      </form>
      <div className="ltl-foot">
        <button className="btn ghost" type="button" onClick={onClose}>
          {labels.done}
        </button>
      </div>
    </Modal>
  )
}

// A new list: name, note, ranked or not. It opens on its own page, ready to fill.
function NewListDialog({ labels, locale, onClose }: { labels: LL; locale: Locale; onClose: () => void }) {
  const router = useRouter()
  const id = useId()
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [ranked, setRanked] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    const listId = createList({ name: n, desc: desc.trim(), ranked })
    onClose()
    toast(fill(labels.listCreated, { name: n }))
    router.push(listHref(locale, listId))
  }
  return (
    <Modal title={labels.newList} closeLabel={labels.close} onClose={onClose}>
      <form className="lgf" onSubmit={submit}>
        <div className="lgf-col">
          <label htmlFor={`${id}-name`}>{labels.listName}</label>
          <input id={`${id}-name`} className="inp" type="text" value={name} autoComplete="off" data-autofocus onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="lgf-col">
          <label htmlFor={`${id}-desc`}>{labels.listDesc}</label>
          <textarea id={`${id}-desc`} className="inp" placeholder={labels.listDescPh} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </div>
        <div className="lgf-foot">
          <button className="btn ghost sm" type="button" aria-pressed={ranked} onClick={() => setRanked(!ranked)}>
            <Icon name="list" />
            {labels.rankedL}
          </button>
          <span className="lgf-gap" />
          <button className="btn" type="submit" disabled={!name.trim()}>
            {labels.create}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// Your lists as cards, with a card to start a new one. On the profile it shows the latest few.
export function MyLists({ locale, labels, n, limit }: { locale: Locale; labels: LL; n: number; limit?: number }) {
  const me = useMe()
  const [creating, setCreating] = useState(false)
  const lists = myLists(me)
  const shown = limit ? lists.slice(0, limit) : lists
  return (
    <section className="sec">
      <Edge n={n} />
      <div className="sh">
        <h2>{labels.yourLists}</h2>
        {limit && lists.length > limit ? (
          <Link className="sh-btn" href={`/${locale}/lists`}>
            {labels.allLists}
          </Link>
        ) : null}
      </div>
      {me.ready && (
        <>
          <div className="lgrid">
            {shown.map((l) => (
              <MyListCard key={l.id} me={me} l={l} locale={locale} labels={labels} />
            ))}
            <button className="lc-new" type="button" onClick={() => setCreating(true)}>
              <Icon name="plus" />
              <span>{labels.newList}</span>
            </button>
          </div>
          {!lists.length && <p className="lnote">{labels.noLists}</p>}
        </>
      )}
      {creating && <NewListDialog labels={labels} locale={locale} onClose={() => setCreating(false)} />}
    </section>
  )
}

// On a title page: your lists that hold it, then the members' lists that do. Hidden when there are none.
export function ListsWith({ snap, lists, locale, labels, n }: { snap: Snap; lists: ListSummary[]; locale: Locale; labels: LL; n: number }) {
  const me = useMe()
  const ref = refOf(snap)
  const mine = myLists(me).filter((l) => l.items.includes(ref))
  if (!mine.length && !lists.length) return null
  return (
    <section className="sec">
      <Edge n={n} />
      <div className="sh">
        <h2>{labels.listsWith}</h2>
      </div>
      <div className="row lrow">
        {mine.map((l) => (
          <MyListCard key={l.id} me={me} l={l} locale={locale} labels={labels} />
        ))}
        {lists.map((l) => (
          <MemberListCard key={l.id} l={l} locale={locale} labels={labels} />
        ))}
      </div>
    </section>
  )
}

// Liking a member's list, as on Letterboxd.
export function LikeList({ id, likes, labels, locale }: { id: string; likes: number; labels: LL; locale: Locale }) {
  const me = useMe()
  const on = !!me.likedLists[id]
  const count = (likes + (on ? 1 : 0)).toLocaleString(intlLocale(locale))
  return (
    <button className="btn ghost" type="button" aria-pressed={on} aria-label={fill(labels.likeList, { n: count })} onClick={() => toggleListLike(id)}>
      <Icon name="heart" />
      {count}
    </button>
  )
}

// One of your lists. An empty list opens ready to edit. Editing changes it as you go: name, note, ranked or not,
// the order of its titles; titles are added from search and removed one by one; the list can be deleted.
export function MyListView({ id, locale, labels }: { id: string; locale: Locale; labels: LL }) {
  const me = useMe()
  const router = useRouter()
  const uid = useId()
  const [editing, setEditing] = useState<boolean | null>(null)
  const [adding, setAdding] = useState(false)
  const [asking, setAsking] = useState(false)
  const [gone, setGone] = useState(false) // deleted: waits for the lists page instead of saying it is not found
  const box = useRef<HTMLDivElement>(null)
  const del = useRef<HTMLButtonElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  // After a title moves or leaves, focus stays on the same control of that title, or on its neighbor.
  const focusNext = useRef<{ ref: string; control: string; index: number } | null>(null)
  useEffect(() => {
    const f = focusNext.current
    if (!f || !box.current) return
    focusNext.current = null
    const rows = [...box.current.querySelectorAll<HTMLElement>('.le-items li')]
    const row = rows.find((r) => r.dataset.ref === f.ref) ?? rows[Math.min(f.index, rows.length - 1)]
    const target = row?.querySelector<HTMLButtonElement>(`[data-c="${f.control}"]:not(:disabled)`) ?? row?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    ;(target ?? box.current.querySelector<HTMLElement>('.le-add'))?.focus()
  })
  const askedOnce = useRef(false)
  useEffect(() => {
    if (asking) {
      askedOnce.current = true
      cancel.current?.focus()
    } else if (askedOnce.current) del.current?.focus()
  }, [asking])

  if (!me.ready || gone) return <div className="prof-wait" />
  const l = me.lists.find((x) => x.id === id)
  if (!l)
    return (
      <div className="lh">
        <h1>{labels.listsNav}</h1>
        <p className="empty">{labels.listNotFound}</p>
      </div>
    )
  const edit = editing ?? l.items.length === 0
  const titles = titlesOf(me, l)
  const you = youOf(me, labels)
  const name = say(l.name, locale)
  const desc = say(l.desc, locale)
  const upper = (s: string) => s.toLocaleUpperCase(intlLocale(locale))
  const move = (t: Snap, i: number, by: -1 | 1, control: string) => {
    focusNext.current = { ref: refOf(t), control, index: i + by }
    moveInList(id, refOf(t), by)
  }
  const remove = (t: Snap, i: number) => {
    focusNext.current = { ref: '', control: 'x', index: i }
    toggleInList(id, t)
  }
  return (
    <>
      <header className="lh">
        <h1>{name || labels.untitled}</h1>
        <div className="lh-m">
          <Av name={you.name} hue={you.hue} />
          <span>{labels.you}</span>
          <span aria-hidden="true">·</span>
          <span>{titlesText(titles.length, labels)}</span>
          {l.ranked && <span className="tag">{upper(labels.rankedTag)}</span>}
        </div>
        {desc && !edit && <p>{desc}</p>}
        <div className="lh-a">
          <button
            className="btn ghost"
            type="button"
            aria-pressed={edit}
            onClick={() => {
              setEditing(!edit)
              setAsking(false)
            }}
          >
            <Icon name="edit" />
            {edit ? labels.done : labels.editList}
          </button>
        </div>
      </header>

      {edit && (
        <div ref={box} className="le">
          <div className="lgf-col">
            <label htmlFor={`${uid}-name`}>{labels.listName}</label>
            <input
              id={`${uid}-name`}
              className="inp"
              type="text"
              value={name}
              placeholder={labels.untitled}
              autoComplete="off"
              onChange={(e) => updateList(id, { name: e.target.value })}
              // A blank name stays blank, so each language shows its own "Untitled list".
              onBlur={(e) => !e.target.value.trim() && e.target.value && updateList(id, { name: '' })}
            />
          </div>
          <div className="lgf-col">
            <label htmlFor={`${uid}-desc`}>{labels.listDesc}</label>
            <textarea id={`${uid}-desc`} className="inp" placeholder={labels.listDescPh} value={desc} onChange={(e) => updateList(id, { desc: e.target.value })} />
          </div>
          <div>
            <button className="btn ghost sm" type="button" aria-pressed={!!l.ranked} onClick={() => updateList(id, { ranked: l.ranked ? undefined : 1 })}>
              <Icon name="list" />
              {labels.rankedL}
            </button>
          </div>
          {titles.length > 0 && (
            <ol className="le-items">
              {titles.map((t, i) => (
                <li key={refOf(t)} data-ref={refOf(t)}>
                  <span className="le-n" aria-hidden="true">
                    {i + 1}
                  </span>
                  <Poster poster={t.poster} sizes="40px" />
                  <span className="le-t">
                    <b>{t.title}</b>
                    <span>{t.year}</span>
                  </span>
                  <span className="le-b">
                    <button type="button" data-c="up" aria-label={fill(labels.moveUp, { film: t.title })} disabled={i === 0} onClick={() => move(t, i, -1, 'up')}>
                      <Icon name="up" />
                    </button>
                    <button
                      type="button"
                      data-c="down"
                      aria-label={fill(labels.moveDown, { film: t.title })}
                      disabled={i === titles.length - 1}
                      onClick={() => move(t, i, 1, 'down')}
                    >
                      <Icon name="down" />
                    </button>
                    <button type="button" data-c="x" aria-label={fill(labels.removeFromList, { film: t.title })} onClick={() => remove(t, i)}>
                      <Icon name="close" />
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          )}
          {asking ? (
            <div key="ask" className="lgf-foot" role="alert">
              <span className="lgf-ask">{labels.deleteListAsk}</span>
              <button ref={cancel} className="btn ghost" type="button" onClick={() => setAsking(false)}>
                {labels.cancel}
              </button>
              <button
                className="btn danger"
                type="button"
                onClick={() => {
                  // The deleted list's page leaves the history, and focus waits on the page for the lists.
                  setGone(true)
                  deleteList(id)
                  toast(labels.listDeleted)
                  router.replace(`/${locale}/lists`)
                  document.getElementById('main')?.focus()
                }}
              >
                {labels.deleteList}
              </button>
            </div>
          ) : (
            <div key="foot" className="lgf-foot">
              <button
                className="btn le-add"
                type="button"
                onClick={() => {
                  // An empty list opened in edit mode stays in it once titles arrive.
                  setEditing(true)
                  setAdding(true)
                }}
              >
                <Icon name="plus" />
                {labels.addTitle}
              </button>
              <span className="lgf-gap" />
              <button ref={del} className="btn ghost" type="button" onClick={() => setAsking(true)}>
                {labels.deleteList}
              </button>
            </div>
          )}
        </div>
      )}

      {titles.length ? <ListGrid items={titles} ranked={!!l.ranked} locale={locale} /> : !edit && <p className="empty">{labels.emptyList}</p>}

      {adding && (
        <Modal title={labels.addTitle} closeLabel={labels.close} onClose={() => setAdding(false)}>
          <PickTitle
            locale={locale}
            labels={labels}
            onPick={(p) => {
              if (!l.items.includes(refOf(p.snap))) toggleInList(id, p.snap)
              setAdding(false)
            }}
          />
        </Modal>
      )}
    </>
  )
}
