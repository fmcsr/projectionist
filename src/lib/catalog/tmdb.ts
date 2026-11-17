import 'server-only'

import { type Locale, tmdbLanguage } from '@/i18n/config'
import { slugify, upperEn, upperTr } from '@/lib/text'

import { posterColors } from './palette'
import { NEUTRAL, themeFrom } from './theme'
import type { CatalogSource, Kind, PersonRef, TitleDetail, TitleSummary } from './types'

// TMDB source: the full film and series catalog. Posters are used unmodified; colors are extracted from them.
const BASE = 'https://api.themoviedb.org/3'
const IMG = 'https://image.tmdb.org/t/p'
const HOUR = 60 * 60

type Item = {
  id: number
  media_type?: 'movie' | 'tv' | 'person'
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  original_language?: string
  release_date?: string
  first_air_date?: string
  poster_path?: string | null
  backdrop_path?: string | null
  vote_average?: number
  profile_path?: string | null
  known_for?: Item[]
  popularity?: number
}
type Credits = {
  cast: { id: number; name: string; character: string; order: number }[]
  crew: { id: number; name: string; job: string }[]
}
type Details = Item & {
  overview: string
  tagline?: string
  genres: { id: number; name: string }[]
  runtime?: number
  episode_run_time?: number[]
  last_air_date?: string
  status?: string
  vote_count?: number
  created_by?: { id: number; name: string }[]
  credits?: Credits
  recommendations?: { results: Item[] }
}

async function get<T>(path: string, params: Record<string, string>, revalidate = 6 * HOUR): Promise<T | null> {
  const token = process.env.TMDB_READ_TOKEN
  if (!token) return null
  const url = new URL(BASE + path)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, accept: 'application/json' }, next: { revalidate } })
    if (!res.ok) {
      console.error(`TMDB ${path}: ${res.status}`)
      return null
    }
    return (await res.json()) as T
  } catch (error) {
    console.error(`TMDB ${path}:`, error)
    return null
  }
}

const img = (path: string | null | undefined, size: string) => (path ? `${IMG}/${size}${path}` : null)
const kindOf = (x: Item, fallback: Kind): Kind => (x.media_type === 'tv' || x.media_type === 'movie' ? x.media_type : fallback)
const nameOf = (x: Item) => x.title ?? x.name ?? ''
const originalOf = (x: Item) => x.original_title ?? x.original_name ?? nameOf(x)
const yearOf = (x: Item) => (x.release_date ?? x.first_air_date ?? '').slice(0, 4)

// URL key: "78-blade-runner"; just the number when the title has no Latin letters.
const keyOf = (x: Item) => {
  const slug = slugify(originalOf(x)) || slugify(nameOf(x))
  return slug ? `${x.id}-${slug}` : String(x.id)
}
const idOf = (key: string) => {
  const m = /^(\d+)/.exec(key)
  return m ? m[1] : null
}

// Without a TMDB translation the title is in its original language; Turkish uppercasing applies only to Turkish titles.
const labelOf = (x: Item, locale: Locale) => {
  const title = nameOf(x)
  const untranslated = title === originalOf(x) && x.original_language !== 'tr'
  return untranslated || locale === 'en' ? upperEn(title) : upperTr(title)
}

function summary(x: Item, locale: Locale, fallback: Kind): TitleSummary {
  const poster = img(x.poster_path, 'w342')
  return {
    kind: kindOf(x, fallback),
    key: keyOf(x),
    title: nameOf(x),
    label: labelOf(x, locale),
    year: yearOf(x),
    poster: poster ? { type: 'image', src: poster } : null,
    accent: null,
  }
}

const people = (list: { id: number; name: string }[]): PersonRef[] => list.map((p) => ({ key: `${p.id}-${slugify(p.name)}`, name: p.name }))
const CREW_JOBS = ['Director', 'Screenplay', 'Writer', 'Novel', 'Director of Photography', 'Original Music Composer', 'Editor', 'Producer']

async function details(kind: Kind, id: string, locale: Locale): Promise<TitleDetail | null> {
  const d = await get<Details>(`/${kind}/${id}`, { language: tmdbLanguage(locale), append_to_response: 'credits,recommendations' })
  if (!d) return null
  let overview = d.overview
  if (!overview && locale !== 'en') overview = (await get<Details>(`/${kind}/${id}`, { language: 'en-US' }))?.overview ?? ''
  const base = summary(d, locale, kind)
  const colors = d.poster_path ? await posterColors(`${IMG}/w185${d.poster_path}`) : null
  const crewByJob = new Map<string, string[]>()
  for (const c of d.credits?.crew ?? [])
    if (CREW_JOBS.includes(c.job)) crewByJob.set(c.job, [...(crewByJob.get(c.job) ?? []), c.name].filter((v, i, a) => a.indexOf(v) === i))
  const first = yearOf(d)
  const last = (d.last_air_date ?? '').slice(0, 4)
  const backdrop = img(d.backdrop_path, 'w1280')
  return {
    ...base,
    originalTitle: originalOf(d),
    overview,
    tagline: d.tagline || null,
    genres: d.genres.map((g) => g.name),
    makers: kind === 'movie' ? people((d.credits?.crew ?? []).filter((c) => c.job === 'Director')) : people(d.created_by ?? []),
    runtime: d.runtime || d.episode_run_time?.[0] || null,
    years: kind === 'tv' && last && last !== first && d.status === 'Ended' ? `${first}–${last}` : first,
    backdrop: backdrop ? { type: 'image', src: backdrop } : null,
    theme: colors ? themeFrom(colors[0], colors.slice(1)) : NEUTRAL,
    accent: colors ? colors[0] : null,
    rating: d.vote_count ? { average: d.vote_average ?? 0, count: d.vote_count } : null,
    cast: (d.credits?.cast ?? [])
      .sort((a, b) => a.order - b.order)
      .slice(0, 12)
      .map((c) => ({ person: people([c])[0], role: c.character })),
    crew: [...crewByJob].map(([role, names]) => ({ role, text: names.join(', ') })),
    awards: [],
    similar: (d.recommendations?.results ?? []).slice(0, 12).map((x) => summary(x, locale, kind)),
    factCount: 0,
    leadFact: null,
    // Members' ratings, reviews and facts are ours, not TMDB's: they arrive with accounts and the facts archive.
    stats: null,
    reviews: [],
    book: null,
    lists: [],
  }
}

const list = async (path: string, params: Record<string, string>, locale: Locale, kind: Kind, n = 12) =>
  ((await get<{ results: Item[] }>(path, { language: tmdbLanguage(locale), ...params }, 3 * HOUR))?.results ?? [])
    .filter((x) => x.poster_path)
    .slice(0, n)
    .map((x) => summary(x, locale, kind))

// Genre spotlight on the home page: TMDB genre ids.
const SPOT: Record<Kind, number[]> = { movie: [27, 878, 18, 80, 35], tv: [18, 80, 9648, 35, 10765] }

export const tmdbSource: CatalogSource = {
  name: 'tmdb',
  async home(kind, locale) {
    const language = tmdbLanguage(locale)
    const trending = (await get<{ results: Item[] }>(`/trending/${kind}/week`, { language }, 3 * HOUR))?.results ?? []
    const featuredIds = trending.filter((x) => x.backdrop_path && x.poster_path).slice(0, 5)
    const featured = (await Promise.all(featuredIds.map((x) => details(kind, String(x.id), locale)))).filter((x): x is TitleDetail => !!x)
    const genres = (await get<{ genres: { id: number; name: string }[] }>(`/genre/${kind}/list`, { language }, 24 * HOUR))?.genres ?? []
    const top = ((await get<{ results: Item[] }>(`/${kind}/top_rated`, { language }, 24 * HOUR))?.results ?? []).slice(0, 10)
    const spotlight = await Promise.all(
      SPOT[kind].map(async (g) => ({
        id: String(g),
        name: genres.find((x) => x.id === g)?.name ?? String(g),
        items: await list(`/discover/${kind}`, { with_genres: String(g), sort_by: 'popularity.desc', 'vote_count.gte': '200' }, locale, kind, 10),
      })),
    )
    return {
      featured,
      popular: trending.filter((x) => x.poster_path).slice(0, 12).map((x) => summary(x, locale, kind)),
      friends: [],
      fresh:
        kind === 'movie'
          ? { label: 'nowPlaying', items: await list('/movie/now_playing', locale === 'tr' ? { region: 'TR' } : {}, locale, kind) }
          : { label: 'onAir', items: await list('/tv/on_the_air', {}, locale, kind) },
      top: top.map((x) => ({ item: summary(x, locale, kind), score: x.vote_average ?? null })),
      spotlight,
    }
  },
  async title(kind, key, locale) {
    const id = idOf(key)
    return id ? details(kind, id, locale) : null
  },
  async search(query, locale) {
    const q = query.trim()
    if (!q) return { titles: [], people: [] }
    const res = (await get<{ results: Item[] }>('/search/multi', { query: q, language: tmdbLanguage(locale), include_adult: 'false' }, HOUR))?.results ?? []
    return {
      titles: res.filter((x) => x.media_type === 'movie' || x.media_type === 'tv').slice(0, 24).map((x) => summary(x, locale, 'movie')),
      people: res
        .filter((x) => x.media_type === 'person')
        .slice(0, 12)
        .map((p) => ({ ...people([{ id: p.id, name: p.name ?? '' }])[0], image: img(p.profile_path, 'w185'), known: (p.known_for ?? []).map(nameOf).join(', ') })),
    }
  },
  async person(key, locale) {
    const id = idOf(key)
    if (!id) return null
    type P = { id: number; name: string; biography: string; profile_path: string | null; combined_credits?: { cast: Item[]; crew: (Item & { job: string })[] } }
    const p = await get<P>(`/person/${id}`, { language: tmdbLanguage(locale), append_to_response: 'combined_credits' })
    if (!p) return null
    // A film and a series can share a TMDB id, so a credit is identified by both.
    const seen = new Set<string>()
    const known = [...(p.combined_credits?.cast ?? []), ...(p.combined_credits?.crew ?? [])]
      .filter((x) => x.poster_path && (x.media_type === 'movie' || x.media_type === 'tv') && !seen.has(`${x.media_type}${x.id}`) && seen.add(`${x.media_type}${x.id}`))
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .slice(0, 24)
      .map((x) => summary(x, locale, 'movie'))
    return { key: `${p.id}-${slugify(p.name)}`, name: p.name, image: img(p.profile_path, 'w342'), bio: p.biography, known }
  },
  // With the real catalog a first visit starts with an empty diary.
  async seed() {
    return { profile: null, films: {}, diary: [], favs: [], lists: [] }
  },
  async cutNames() {
    return {}
  },
  // Members' lists arrive with accounts.
  async lists() {
    return []
  },
  async list() {
    return null
  },
}
