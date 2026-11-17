import 'server-only'

import type { Locale } from '@/i18n/config'
import { matches, slugify, upperEn, upperTr } from '@/lib/text'

import data from './sample/data.json'
import { MEMBER_LISTS, MY_LISTS, type SampleList } from './sample/lists'
import { refOf, snapOf } from './snap'
import { readableAccent, themeFrom } from './theme'
import type { CatalogSource, Drawing, FactBook, Kind, ListSummary, MySeed, MyTitle, Palette, PersonRef, Review, Stats, TitleDetail, TitleSummary } from './types'

// Sample catalog: the titles of the design prototype (docs/prototype.html) with their poster drawings, extracted by
// scripts/extract-sample.mjs. Used when there is no TMDB key.
type L = { tr: string; en: string }
export type SampleTitle = {
  id: string
  kind: Kind
  t: string
  y: number
  ys?: string
  d?: string
  d_en?: string
  pt?: string // title on the poster, if different
  ps?: string // line under the title on the poster; the year if absent
  ts?: string
  tr?: boolean
  aka?: string[] // Turkish release titles; search matches them too ("yüzüklerin efendisi", "saplantı")
  g: string[]
  pal: Palette
  log: L
  art: boolean
}
// A fact in the prototype's data: its time in seconds in each cut, the cuts where it holds as written (all of them
// when absent), a note for the others, one source or several.
type SampleFact = {
  at: Record<string, number>
  holds?: string[]
  note?: Record<string, L>
  cat: string
  knew: number
  src: [string, string] | [string, string][]
  slug: L
  title: L
  body: L
  spoiler?: boolean | number
  disputed?: boolean | number
}
type Book = { versions: { id: string; year: number; min: number; name: L; short: L }[]; facts: SampleFact[] }
type Details = {
  summary: string
  credits: [string, string][]
  cast: (string | number)[][]
  awards?: { k: string; big: string; small: string; gist: string }[]
}
// Fictional members, their reviews and what they watched lately; the member a first visit's diary belongs to.
type Community = {
  members: Record<string, { name: string; h: number }>
  reviews: { id: string; by: string; film: string; r?: number; liked?: number; likes: number; spoiler?: number; text: L }[]
  feed: Record<Kind, { by: string; film: string; r: number }[]>
}
type SampleMe = {
  profile: { member: string; name: string; handle: string; city: L; bio: L; watched: number; thisYear: number; lists: number; following: number; followers: number }
  films: Record<string, { w?: 1; l?: 1; r?: number; wl?: 1 }>
  diary: { id: string; film: string; date: string; tm?: string; cut?: string; r?: number; l?: 1; rw?: 1; text?: L }[]
  favs: string[]
  earlier: string[]
}

const TITLES = data.titles as unknown as SampleTitle[]
const BY = new Map(TITLES.map((x) => [x.id, x]))
const GENRES = data.genres as Record<string, string>
const BOOKS = data.books as unknown as Record<string, Book>
const CATS = data.cats as Record<string, Record<Locale, { label: string; up: string }>>
const DETAILS = data.details as unknown as Record<string, Record<Locale, Details>>
const POPULAR = data.popular as Record<Kind, string[]>
const TOP = data.top as Record<Kind, string[]>
const COMMUNITY = data.community as unknown as Community
const ME = data.me as unknown as SampleMe
// Genre spotlight on the home page. Sample genres are keyed by their Turkish names, as in the prototype data.
const SPOT: Record<Kind, string[]> = { movie: ['Korku', 'Bilim kurgu', 'Dram', 'Suç', 'Komedi'], tv: ['Dram', 'Suç', 'Gizem', 'Komedi', 'Korku'] }

const get = (id: string) => BY.get(id) as SampleTitle
const refTo = (x: SampleTitle) => refOf({ kind: x.kind, key: x.id })
const upper = (x: SampleTitle, s: string) => (x.tr ? upperTr(s) : upperEn(s))
const genreName = (g: string, locale: Locale) => (locale === 'tr' ? g : (GENRES[g] ?? g))
const rank = (x: SampleTitle) => {
  const i = POPULAR[x.kind].indexOf(x.id)
  return i < 0 ? 99 : i
}

// Poster title size: Archivo Expanded takes about 0.8 em per uppercase letter, 1.1 em when widely spaced.
function titleSize(s: string, ts?: string) {
  const longest = Math.max(...s.split(' ').map((w) => w.length))
  const n = s.length
  const byLen = n <= 4 ? 21 : n <= 8 ? 16 : n <= 12 ? 13 : n <= 18 ? 10.5 : n <= 26 ? 8.6 : 7.2
  return Math.min(byLen, 86 / (longest * (ts === 'wide' ? 1.1 : 0.8))).toFixed(1) + 'cqw'
}

function drawing(x: SampleTitle): Drawing {
  const T = upper(x, x.pt || x.t)
  return { art: x.art ? x.id : null, palette: x.pal, title: T, titleSize: titleSize(T, x.ts), wide: x.ts === 'wide', sub: x.ps ?? String(x.ys || x.y), bill: upper(x, x.d || '') }
}

function summary(x: SampleTitle): TitleSummary {
  return {
    kind: x.kind,
    key: x.id,
    title: x.t,
    label: upper(x, x.t),
    year: String(x.ys || x.y),
    poster: { type: 'drawing', drawing: drawing(x) },
    accent: readableAccent(x.pal.accent),
  }
}

// The person key comes from the Turkish name; the shown name follows the language: "Lana ve Lilly Wachowski" / "Lana and Lilly Wachowski".
function makers(x: SampleTitle, locale: Locale): PersonRef[] {
  if (!x.d) return []
  const keys = x.d.split(/,\s*/)
  const names = (locale === 'en' && x.d_en ? x.d_en : x.d).split(/,\s*/)
  return keys.map((k, i) => ({ key: slugify(k), name: names[i] ?? k }))
}

function similar(x: SampleTitle) {
  return TITLES.filter((y) => y.id !== x.id && y.kind === x.kind && y.g.some((g) => x.g.includes(g)))
    .sort((a, b) => rank(a) - rank(b) || b.y - a.y)
    .slice(0, 6)
    .map(summary)
}

// The members' numbers for a title, as in the prototype: drawn from a seed made of its id, so they stay the same on
// every visit. The top lists take the highest averages in their order; other titles land between 3 and 4.6.
const hashStr = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const TOPSET = new Set([...TOP.movie, ...TOP.tv])
const RANKAVG = new Map([...TOP.movie.map((id, i) => [id, 4.62 - i * 0.035] as const), ...TOP.tv.map((id, i) => [id, 4.66 - i * 0.035] as const)])
function statOf(id: string): Stats {
  const r = random((hashStr(id) % 2147483000) + 1)
  const top = TOPSET.has(id)
  const avg = RANKAVG.get(id) ?? Math.min(4.6, 3.05 + r() * 1.2 + (top ? 0.4 : 0))
  const watched = Math.round(Math.exp(10.2 + r() * 3.6 + (top ? 0.8 : 0)))
  // Ten half-star steps around the average.
  const bins = Array.from({ length: 10 }, (_, i) => {
    const d = (i + 1) / 2 - avg
    return Math.exp(-(d * d) / 0.62) * (0.9 + r() * 0.2)
  })
  return { avg, watched, reviews: Math.round(watched * (0.05 + r() * 0.05)), lists: Math.round(watched * (0.02 + r() * 0.03)), bins }
}

const member = (id: string) => ({ name: COMMUNITY.members[id]?.name ?? id, hue: COMMUNITY.members[id]?.h ?? 0 })

// Reviews by the sample members, the most liked first.
const reviewsOf = (x: SampleTitle, locale: Locale): Review[] =>
  COMMUNITY.reviews
    .filter((r) => r.film === x.id)
    .sort((a, b) => b.likes - a.likes)
    .map((r) => ({ id: r.id, by: member(r.by), rating: r.r ?? null, liked: !!r.liked, likes: r.likes, spoiler: !!r.spoiler, text: r.text[locale] }))

function bookOf(x: SampleTitle, locale: Locale): FactBook | null {
  const b = BOOKS[x.id]
  if (!b) return null
  return {
    cuts: b.versions.map((v) => ({ id: v.id, year: v.year, min: v.min, name: v.name[locale], short: v.short[locale] })),
    facts: b.facts.map((f) => ({
      at: f.at,
      holds: f.holds ?? Object.keys(f.at),
      note: Object.fromEntries(Object.entries(f.note ?? {}).map(([cut, text]) => [cut, text[locale]])),
      cat: CATS[f.cat]?.[locale] ?? { label: f.cat, up: f.cat.toUpperCase() },
      slug: f.slug[locale],
      title: f.title[locale],
      body: f.body[locale],
      sources: (typeof f.src[0] === 'string' ? [f.src] : f.src) as [string, string][],
      spoiler: !!f.spoiler,
      disputed: !!f.disputed,
      knew: f.knew,
    })),
  }
}

// The members' lists: the card shows the first five posters.
function listSummary(l: SampleList, locale: Locale): ListSummary {
  const items = l.items.filter((id) => BY.has(id))
  return {
    id: l.id,
    name: l.name[locale],
    desc: l.desc[locale],
    by: member(l.by),
    ranked: !!l.ranked,
    count: items.length,
    likes: l.likes,
    posters: items.slice(0, 5).map((id) => summary(get(id))),
  }
}
const byLikes = (a: SampleList, b: SampleList) => b.likes - a.likes

function detail(x: SampleTitle, locale: Locale): TitleDetail {
  const det = DETAILS[x.id]?.[locale]
  const book = BOOKS[x.id]
  return {
    ...summary(x),
    originalTitle: x.t,
    overview: det?.summary ?? x.log[locale],
    tagline: null,
    genres: x.g.map((g) => genreName(g, locale)),
    makers: makers(x, locale),
    runtime: book ? book.versions[book.versions.length - 1].min : null,
    years: String(x.ys || x.y),
    backdrop: { type: 'drawing', art: x.art ? x.id : null, palette: x.pal },
    theme: themeFrom(x.pal.accent, [x.pal.ink, x.pal.tint, x.pal.fg]),
    rating: null,
    cast: (det?.cast ?? []).map(([name, role]) => ({ person: { key: slugify(String(name)), name: String(name) }, role: String(role) })),
    crew: (det?.credits ?? []).map(([role, text]) => ({ role, text })),
    awards: det?.awards ?? [],
    similar: similar(x),
    factCount: book?.facts.length ?? 0,
    leadFact: book ? (book.facts.find((f) => !f.spoiler)?.title[locale] ?? null) : null,
    stats: statOf(x.id),
    reviews: reviewsOf(x, locale),
    book: bookOf(x, locale),
    lists: MEMBER_LISTS.filter((l) => l.items.includes(x.id))
      .sort(byLikes)
      .map((l) => listSummary(l, locale)),
  }
}

// The sample member's diary, ratings, favorites, lists and the films watched before the diary, for a first visit.
function seedOf(locale: Locale): MySeed {
  const known = (id: string) => BY.has(id)
  const snap = (id: string) => snapOf(detail(get(id), locale))
  const ref = (id: string) => refTo(get(id))
  const p = ME.profile
  const films: Record<string, MyTitle> = Object.fromEntries(
    Object.entries(ME.films)
      .filter(([id]) => known(id))
      .map(([id, s]) => [ref(id), { ...s, t: snap(id) }]),
  )
  // Films watched before the diary are watched titles too; titles on the lists only need what draws them.
  for (const id of ME.earlier.filter(known)) films[ref(id)] ??= { t: snap(id), w: 1 }
  for (const l of MY_LISTS) for (const id of l.items.filter(known)) films[ref(id)] ??= { t: snap(id) }
  const listed = Object.values(films).filter((f) => f.w).length
  return {
    profile: {
      name: p.name,
      handle: p.handle,
      city: p.city,
      bio: p.bio,
      hue: member(p.member).hue,
      // The member's count includes the titles listed here, which are counted as they are marked.
      watched: p.watched - listed,
      thisYear: p.thisYear,
      following: p.following,
      followers: p.followers,
    },
    films,
    diary: ME.diary.filter((d) => known(d.film)).map(({ film, ...d }) => ({ ...d, ref: ref(film) })),
    favs: ME.favs.filter(known).map(ref),
    lists: MY_LISTS.map((l) => {
      const at = Date.parse(`${l.updated}T12:00:00Z`)
      return { id: l.id, name: l.name, desc: l.desc, ranked: l.ranked ? 1 : undefined, items: l.items.filter(known).map(ref), created: at, updated: at }
    }),
  }
}

// Titles a person is credited on: as director or creator, or as cast in films that have full credits.
function credited(key: string, locale: Locale) {
  const found: { name: string; titles: SampleTitle[] } = { name: '', titles: [] }
  for (const x of TITLES) {
    const m = makers(x, locale).find((p) => p.key === key)
    const c = DETAILS[x.id]?.[locale]?.cast.find(([name]) => slugify(String(name)) === key)
    if (m || c) {
      found.name ||= m ? m.name : String(c?.[0])
      found.titles.push(x)
    }
  }
  return found.titles.length ? found : null
}

export const sampleSource: CatalogSource = {
  name: 'sample',
  async home(kind, locale) {
    const added = Object.entries(data.added as Record<string, string>)
      .filter(([id]) => BY.get(id)?.kind === kind)
      .sort((a, b) => b[1].localeCompare(a[1]))
    return {
      featured: (data.featured as Record<Kind, string[]>)[kind].map((id) => detail(get(id), locale)),
      popular: POPULAR[kind].map((id) => summary(get(id))),
      friends: COMMUNITY.feed[kind].filter((x) => BY.has(x.film)).map((x) => ({ item: summary(get(x.film)), by: member(x.by), rating: x.r })),
      fresh: { label: 'added', items: added.map(([id]) => summary(get(id))) },
      top: TOP[kind].slice(0, 10).map((id) => ({ item: summary(get(id)), score: statOf(id).avg })),
      spotlight: SPOT[kind].map((g) => ({
        id: slugify(g),
        name: genreName(g, locale),
        items: TITLES.filter((x) => x.kind === kind && x.g.includes(g))
          .sort((a, b) => rank(a) - rank(b))
          .slice(0, 10)
          .map(summary),
      })),
    }
  },
  async title(kind, key, locale) {
    const x = BY.get(key)
    return x && x.kind === kind ? detail(x, locale) : null
  },
  async search(query, locale) {
    if (!query.trim()) return { titles: [], people: [] }
    const titles = TITLES.filter((x) => [x.t, ...(x.aka ?? [])].some((name) => matches(name, query)))
      .slice(0, 24)
      .map(summary)
    const people = new Map<string, { key: string; name: string; image: null; known: string }>()
    for (const x of TITLES)
      for (const p of makers(x, locale))
        if (matches(p.name, query)) {
          const prev = people.get(p.key)
          people.set(p.key, { key: p.key, name: p.name, image: null, known: prev ? `${prev.known}, ${x.t}` : x.t })
        }
    return { titles, people: [...people.values()].slice(0, 12) }
  },
  async person(key, locale) {
    const found = credited(key, locale)
    if (!found) return null
    return { key, name: found.name, image: null, bio: '', known: found.titles.map(summary) }
  },
  async seed(locale) {
    return seedOf(locale)
  },
  async lists(locale) {
    return [...MEMBER_LISTS].sort(byLikes).map((l) => listSummary(l, locale))
  },
  async list(id, locale) {
    const l = MEMBER_LISTS.find((x) => x.id === id)
    if (!l) return null
    return { ...listSummary(l, locale), items: l.items.filter((x) => BY.has(x)).map((x) => summary(get(x))) }
  },
  async cutNames(locale) {
    return Object.fromEntries(
      Object.entries(BOOKS)
        .filter(([id]) => BY.has(id))
        .map(([id, b]) => [refTo(get(id)), Object.fromEntries(b.versions.map((v) => [v.id, v.short[locale]]))]),
    )
  },
}
