import type { Locale } from '@/i18n/config'

// Source-independent shape of catalog data. Pages only know this; the data comes from TMDB or the sample catalog.
export type Kind = 'movie' | 'tv'

export type Palette = { bg: string; surface: string; tint: string; fg: string; paper: string; accent: string; ink: string; title?: string }

// Light and signal colors: from the film's colors on film pages, navy elsewhere.
export type Theme = { c1: string; c2: string; c3: string; mark: string; sig: string; onsig: string; surf: string; surf2: string }

// Our own poster drawing (sample catalog). When art is null it is Jaws's layered poster.
export type Drawing = { art: string | null; palette: Palette; title: string; titleSize: string; wide: boolean; sub: string; bill: string }

export type Poster = { type: 'image'; src: string } | { type: 'drawing'; drawing: Drawing }

export type TitleSummary = {
  kind: Kind
  key: string // URL segment: "78-blade-runner" on TMDB, "bladerunner" in the sample catalog
  title: string
  label: string // poster label: uppercased by the language of the text
  year: string
  poster: Poster | null
  accent: string | null
}

export type PersonRef = { key: string; name: string }

export type TitleDetail = TitleSummary & {
  originalTitle: string
  overview: string
  tagline: string | null
  genres: string[]
  makers: PersonRef[] // directors for films, creators for series
  runtime: number | null
  years: string
  backdrop: { type: 'image'; src: string } | { type: 'drawing'; art: string | null; palette: Palette } | null
  theme: Theme
  rating: { average: number; count: number } | null
  cast: { person: PersonRef; role: string }[]
  crew: { role: string; text: string }[] // text may only contain <i>; rendered with Rich
  awards: { k: string; big: string; small: string; gist: string }[]
  similar: TitleSummary[]
  factCount: number
  leadFact: string | null
}

export type HomeData = {
  featured: TitleDetail[]
  popular: TitleSummary[]
  fresh: { label: 'nowPlaying' | 'onAir' | 'added'; items: TitleSummary[] }
  top: { item: TitleSummary; score: number | null }[]
  spotlight: { id: string; name: string; items: TitleSummary[] }[]
}

export type SearchResult = {
  titles: TitleSummary[]
  people: (PersonRef & { image: string | null; known: string })[]
}

export type PersonDetail = { key: string; name: string; image: string | null; bio: string; known: TitleSummary[] }

export interface CatalogSource {
  name: 'tmdb' | 'sample'
  home(kind: Kind, locale: Locale): Promise<HomeData>
  title(kind: Kind, key: string, locale: Locale): Promise<TitleDetail | null>
  search(query: string, locale: Locale): Promise<SearchResult>
  person(key: string, locale: Locale): Promise<PersonDetail | null>
}
