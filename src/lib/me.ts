import { useSyncExternalStore } from 'react'

import type { Locale } from '@/i18n/config'

import { refOf } from './catalog/snap'
import type { Entry, MyList, MySeed, MyTitle, Snap, Text } from './catalog/types'

// Your diary, ratings, likes, watchlist, favorites and lists. Until accounts arrive (phase three) they live in this
// browser's storage, one store per catalog, so sample titles and TMDB titles never mix. A first visit starts from the
// sample member's diary in the sample catalog and from an empty one with TMDB (the seed route).
export type View = 'log' | 'table' | 'cal'
export type Me = MySeed & {
  ready: boolean // kept in memory only: the store was read and, on a first visit, the seed arrived or failed
  seeded: boolean // the starting diary arrived; until it does, every visit asks for it again
  react: Record<string, 'new' | 'knew'> // reactions to facts, by "kind:key#index"
  likedReviews: Record<string, 1> // members' reviews you liked
  likedLists: Record<string, 1> // members' lists you liked
  ver: Record<string, string> // the cut you watch, by title
  view: View // diary view
  cal: string // calendar month, "2026-10"; empty for the month of the latest entry
}

const EMPTY: Me = {
  ready: false,
  seeded: false,
  profile: null,
  films: {},
  diary: [],
  favs: [],
  lists: [],
  react: {},
  likedReviews: {},
  likedLists: {},
  ver: {},
  view: 'log',
  cal: '',
}
export const MAX_FAVS = 4
const storageKey = () => `pj-me-v1-${document.documentElement.dataset.catalog ?? 'sample'}`

let state: Me | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

// Stores saved before lists arrived kept the sample member's older titles apart ("earlier") and counted the titles
// marked watched here ("added"). Those titles become watched titles, and the profile's count absorbs the rest, so
// the number of films you see stays the same. Such a store asks for the seed once more, for the lists it lacks.
type Stored = Partial<Omit<Me, 'films'>> & { films: Record<string, MyTitle>; diary: Entry[]; earlier?: Snap[]; added?: number }
function migrate(raw: Stored): Me {
  const films = { ...raw.films }
  for (const t of raw.earlier ?? []) films[refOf(t)] ??= { t, w: 1 }
  let profile = raw.profile ?? null
  if (profile && typeof raw.added === 'number') {
    const watched = Object.values(films).filter((f) => f.w).length
    profile = { ...profile, watched: profile.watched + raw.added - watched }
  }
  const { earlier: _earlier, added: _added, ...rest } = raw
  const seeded = raw.lists !== undefined && !!(raw.seeded ?? raw.ready)
  return { ...EMPTY, ...rest, films, profile, seeded, ready: seeded }
}

function read(): Me {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey()) ?? 'null')
    if (s && typeof s.films === 'object' && Array.isArray(s.diary)) return migrate(s)
  } catch {
    // Storage is blocked or the stored value is damaged: start afresh.
  }
  return EMPTY
}
const current = () => (state ??= read())

function write(next: Me) {
  state = next
  try {
    const { ready: _ready, ...kept } = next
    localStorage.setItem(storageKey(), JSON.stringify(kept))
  } catch {
    // Private browsing or full storage: the change lasts until the page closes.
  }
  notify()
}
const update = (fn: (s: Me) => Me) => write(fn(current()))

// Another tab changed the store.
function onStorage(e: StorageEvent) {
  if (e.key !== null && e.key !== storageKey()) return
  const ready = current().ready
  state = read()
  if (ready) state = { ...state, ready: true }
  notify()
}
function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener('storage', onStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (!listeners.size) window.removeEventListener('storage', onStorage)
  }
}

// The server, and the first render in the browser, see an empty store that is not ready; the stored one follows.
export const useMe = () => useSyncExternalStore(subscribe, current, () => EMPTY)
// The store outside React (tests).
export const readMe = () => current()

// The seed under what you did before it arrived: your marks on a title win over the seed's, favorites are joined,
// and an entry or list you already have (an older store asking again) is kept as you left it.
const byId = <T extends { id: string }>(items: T[]) => [...new Map(items.map((x) => [x.id, x])).values()]
function merge(seed: MySeed, cur: Me): Me {
  const films = { ...seed.films }
  for (const [ref, mine] of Object.entries(cur.films)) films[ref] = { ...films[ref], ...mine }
  return {
    ...cur,
    profile: seed.profile,
    films,
    diary: byId([...seed.diary, ...cur.diary]),
    favs: [...new Set([...seed.favs, ...cur.favs])].slice(0, MAX_FAVS),
    lists: byId([...seed.lists, ...cur.lists]),
    seeded: true,
    ready: true,
  }
}

// A first visit fetches its starting diary. If that fails, the page shows what there is and the next visit asks again.
let seeding = false
export function ensureSeed(locale: Locale) {
  if (seeding || current().seeded) return
  seeding = true
  fetch(`/${locale}/me/seed`)
    .then((res) => (res.ok ? (res.json() as Promise<MySeed>) : null))
    .catch(() => null)
    .then((seed) => {
      const cur = current()
      if (cur.seeded) return
      if (seed) return write(merge(seed, cur))
      state = { ...cur, ready: true }
      notify()
    })
    .finally(() => (seeding = false))
}

// Keeps what the diary needs to draw a title.
const keep = (s: Me, t: Snap): Me => ({ ...s, films: { ...s.films, [refOf(t)]: { ...s.films[refOf(t)], t } } })

// Updates a title. A title you watch for the first time leaves your watchlist, as on Letterboxd.
function put(s: Me, t: Snap, patch: Partial<MyTitle>): Me {
  const ref = refOf(t)
  const prev = s.films[ref]
  const next: MyTitle = { ...prev, ...patch, t }
  if (next.w && !prev?.w) delete next.wl
  return { ...s, films: { ...s.films, [ref]: next } }
}

// Rating or liking a title marks it watched, as on Letterboxd. A rating of 0 removes yours.
export const rate = (t: Snap, r: number) => update((s) => put(s, t, r ? { r, w: 1 } : { r: undefined }))
export const toggleLike = (t: Snap) => update((s) => (s.films[refOf(t)]?.l ? put(s, t, { l: undefined }) : put(s, t, { l: Date.now(), w: 1 })))
export const toggleWatchlist = (t: Snap) => update((s) => put(s, t, { wl: s.films[refOf(t)]?.wl ? undefined : Date.now() }))
// Unwatching a title also takes back its rating and like, which only a watched title has. Diary entries stay.
export const toggleWatched = (t: Snap) =>
  update((s) => (s.films[refOf(t)]?.w ? put(s, t, { w: undefined, r: undefined, l: undefined }) : put(s, t, { w: 1 })))

// Logging marks the title watched, sets your rating and like if you gave them, and remembers the cut.
export function log(t: Snap, e: Omit<Entry, 'id' | 'ref'>) {
  update((s) => {
    const ref = refOf(t)
    const prev = s.films[ref]
    const next = put(s, t, { w: 1, ...(e.r ? { r: e.r } : {}), ...(e.l ? { l: prev?.l ?? Date.now() } : {}) })
    const title = { ...next.films[ref] }
    delete title.wl
    return {
      ...next,
      films: { ...next.films, [ref]: title },
      diary: [...next.diary, { id: `m${Date.now()}`, ref, ...e }],
      ver: e.cut ? { ...next.ver, [ref]: e.cut } : next.ver,
    }
  })
}

// Editing an entry keeps its id and title; a rating or like given here becomes the title's too.
export function editEntry(id: string, t: Snap, e: Omit<Entry, 'id' | 'ref'>) {
  update((s) => {
    const ref = refOf(t)
    if (!s.diary.some((d) => d.id === id)) return s
    const prev = s.films[ref]
    const next = put(s, t, { w: 1, ...(e.r ? { r: e.r } : {}), ...(e.l ? { l: prev?.l ?? Date.now() } : {}) })
    return {
      ...next,
      diary: next.diary.map((d) => (d.id === id ? { id, ref, ...e } : d)),
      ver: e.cut ? { ...next.ver, [ref]: e.cut } : next.ver,
    }
  })
}
export const deleteEntry = (id: string) => update((s) => ({ ...s, diary: s.diary.filter((d) => d.id !== id) }))

const toggleIn = (set: Record<string, 1>, id: string) => {
  const next = { ...set }
  if (next[id]) delete next[id]
  else next[id] = 1
  return next
}
export const toggleReviewLike = (id: string) => update((s) => ({ ...s, likedReviews: toggleIn(s.likedReviews, id) }))
export const toggleListLike = (id: string) => update((s) => ({ ...s, likedLists: toggleIn(s.likedLists, id) }))

// Favorites: up to four titles you pick for your profile, as on Letterboxd.
export const addFav = (t: Snap) =>
  update((s) => (s.favs.includes(refOf(t)) || s.favs.length >= MAX_FAVS ? s : { ...keep(s, t), favs: [...s.favs, refOf(t)] }))
export const removeFav = (ref: string) => update((s) => ({ ...s, favs: s.favs.filter((f) => f !== ref) }))

// Lists: yours, newest change first. A new one can start with the title it was made from.
const listId = () => `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
export function createList(l: { name: string; desc?: string; ranked?: boolean }, first?: Snap) {
  const id = listId()
  const now = Date.now()
  update((s) => {
    const next = first ? keep(s, first) : s
    const list: MyList = { id, name: l.name, desc: l.desc || undefined, ranked: l.ranked ? 1 : undefined, items: first ? [refOf(first)] : [], created: now, updated: now }
    return { ...next, lists: [list, ...next.lists] }
  })
  return id
}
const changeList = (s: Me, id: string, fn: (l: MyList) => MyList): Me => ({
  ...s,
  lists: s.lists.map((l) => (l.id === id ? { ...fn(l), updated: Date.now() } : l)),
})
export const updateList = (id: string, patch: Partial<Pick<MyList, 'name' | 'desc' | 'ranked'>>) => update((s) => changeList(s, id, (l) => ({ ...l, ...patch })))
export const deleteList = (id: string) => update((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== id) }))
export const toggleInList = (id: string, t: Snap) =>
  update((s) => {
    const ref = refOf(t)
    return changeList(keep(s, t), id, (l) => ({ ...l, items: l.items.includes(ref) ? l.items.filter((r) => r !== ref) : [...l.items, ref] }))
  })
export const moveInList = (id: string, ref: string, by: -1 | 1) =>
  update((s) =>
    changeList(s, id, (l) => {
      const i = l.items.indexOf(ref)
      const j = i + by
      if (i < 0 || j < 0 || j >= l.items.length) return l
      const items = [...l.items]
      ;[items[i], items[j]] = [items[j], items[i]]
      return { ...l, items }
    }),
  )
export const myLists = (s: Me) => [...s.lists].sort((a, b) => b.updated - a.updated)

export const react = (key: string, v: 'new' | 'knew') =>
  update((s) => {
    const r = { ...s.react }
    if (r[key] === v) delete r[key]
    else r[key] = v
    return { ...s, react: r }
  })
export const setCut = (ref: string, cut: string) => update((s) => ({ ...s, ver: { ...s.ver, [ref]: cut } }))
export const setView = (view: View) => update((s) => ({ ...s, view }))
export const setCal = (cal: string) => update((s) => ({ ...s, cal }))

// Newest first: by date, then time, then the order they were saved in.
export const byDate = (a: Entry, b: Entry) => b.date.localeCompare(a.date) || (b.tm ?? '').localeCompare(a.tm ?? '') || b.id.localeCompare(a.id)
export const say = (text: Text | undefined, locale: Locale) => (text == null ? '' : typeof text === 'string' ? text : (text[locale] ?? text.tr))
// The films you watched: the profile's count from before this diary, plus every title marked watched here.
export const watchedTotal = (s: Me) => (s.profile?.watched ?? 0) + Object.values(s.films).filter((f) => f.w).length
export const thisYear = (s: Me) => (s.profile?.thisYear ?? 0) + s.diary.filter((d) => d.date.startsWith(String(new Date().getFullYear()))).length

const pad = (n: number) => String(n).padStart(2, '0')
// Today in local time, "2026-11-17"; the date input and the calendar use local dates.
export const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const localTime = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

// The profile shelf: the diary's titles, newest first, then the other titles you watched.
export function archive(s: Me): Snap[] {
  const seen = new Set<string>()
  const out: Snap[] = []
  const add = (t: Snap | undefined) => {
    if (!t || seen.has(refOf(t))) return
    seen.add(refOf(t))
    out.push(t)
  }
  ;[...s.diary].sort(byDate).forEach((d) => add(s.films[d.ref]?.t))
  Object.values(s.films)
    .filter((f) => f.w)
    .forEach((f) => add(f.t))
  return out
}

// Your watchlist, the latest addition first.
export const watchlist = (s: Me) =>
  Object.values(s.films)
    .filter((f) => f.wl)
    .sort((a, b) => (b.wl ?? 0) - (a.wl ?? 0))
    .map((f) => f.t)

// Titles you liked, the latest first.
export const likes = (s: Me) =>
  Object.values(s.films)
    .filter((f) => f.l)
    .sort((a, b) => (b.l ?? 0) - (a.l ?? 0))
