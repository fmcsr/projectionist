import 'server-only'

import type { Locale } from '@/i18n/config'
import { fold, slugify, upperEn, upperTr } from '@/lib/text'

import data from './sample/data.json'
import { EXTRA_ADDED, EXTRA_TITLES } from './sample/extra'
import { readableAccent, themeFrom } from './theme'
import type { CatalogSource, Drawing, Kind, Palette, PersonRef, TitleDetail, TitleSummary } from './types'

// Örnek katalog: tasarım prototipindeki 69 yapım ve sonradan eklenenler (sample/extra.ts), afiş çizimleriyle.
// TMDB anahtarı yokken kullanılır.
type L = { tr: string; en: string }
export type SampleTitle = {
  id: string
  kind: Kind
  t: string
  y: number
  ys?: string
  d?: string
  d_en?: string
  pt?: string // afişteki ad, adından farklıysa
  ps?: string // afişte adın altındaki satır; yoksa yıl
  ts?: string
  tr?: boolean
  g: string[]
  pal: Palette
  log: L
  art: boolean
}
type Book = { versions: { id: string; min: number }[]; facts: { title: L; spoiler?: boolean }[] }
type Details = {
  summary: string
  credits: [string, string][]
  cast: (string | number)[][]
  awards?: { k: string; big: string; small: string; gist: string }[]
}

const TITLES = [...(data.titles as unknown as SampleTitle[]), ...EXTRA_TITLES]
const BY = new Map(TITLES.map((x) => [x.id, x]))
const GENRES = data.genres as Record<string, string>
const BOOKS = data.books as unknown as Record<string, Book>
const DETAILS = data.details as unknown as Record<string, Record<Locale, Details>>
const POPULAR = data.popular as Record<Kind, string[]>
const SPOT: Record<Kind, string[]> = { movie: ['Korku', 'Bilim kurgu', 'Dram', 'Suç', 'Komedi'], tv: ['Dram', 'Suç', 'Gizem', 'Komedi', 'Korku'] }

const get = (id: string) => BY.get(id) as SampleTitle
const upper = (x: SampleTitle, s: string) => (x.tr ? upperTr(s) : upperEn(s))
const genreName = (g: string, locale: Locale) => (locale === 'tr' ? g : (GENRES[g] ?? g))
const rank = (x: SampleTitle) => {
  const i = POPULAR[x.kind].indexOf(x.id)
  return i < 0 ? 99 : i
}

// Afiş başlığının boyutu: Archivo Expanded büyük harfte harf başına yaklaşık 0,8 em, geniş aralıkta 1,1 em.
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

// Kişi anahtarı Türkçe addan, görünen ad dile göre: "Lana ve Lilly Wachowski" / "Lana and Lilly Wachowski".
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
  }
}

// Kişinin adı geçen yapımlar: yönetmen ya da yaratıcı olarak veya künyesi olan filmlerde oyuncu olarak.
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
    const added = Object.entries({ ...(data.added as Record<string, string>), ...EXTRA_ADDED })
      .filter(([id]) => BY.get(id)?.kind === kind)
      .sort((a, b) => b[1].localeCompare(a[1]))
    return {
      featured: (data.featured as Record<Kind, string[]>)[kind].map((id) => detail(get(id), locale)),
      popular: POPULAR[kind].map((id) => summary(get(id))),
      fresh: { label: 'added', items: added.map(([id]) => summary(get(id))) },
      top: (data.top as Record<Kind, string[]>)[kind].slice(0, 5).map((id) => ({ item: summary(get(id)), score: null })),
      spotlight: SPOT[kind].map((g) => ({
        id: slugify(g),
        name: genreName(g, locale),
        items: TITLES.filter((x) => x.kind === kind && x.g.includes(g))
          .sort((a, b) => rank(a) - rank(b))
          .slice(0, 6)
          .map(summary),
      })),
    }
  },
  async title(kind, key, locale) {
    const x = BY.get(key)
    return x && x.kind === kind ? detail(x, locale) : null
  },
  async search(query, locale) {
    const k = fold(query.trim())
    if (!k) return { titles: [], people: [] }
    const titles = TITLES.filter((x) => fold(x.t).includes(k)).slice(0, 24).map(summary)
    const people = new Map<string, { key: string; name: string; image: null; known: string }>()
    for (const x of TITLES)
      for (const p of makers(x, locale))
        if (fold(p.name).includes(k)) {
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
}
