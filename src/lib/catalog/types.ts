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

// The community's numbers for a title: average out of 5, a ten-step half-star histogram and counts.
export type Stats = { avg: number; watched: number; reviews: number; lists: number; bins: number[] }
export type Review = { id: string; by: { name: string; hue: number }; rating: number | null; liked: boolean; likes: number; spoiler: boolean; text: string }

// Facts for one title, in the page's language. A fact has a time in seconds in each cut it appears in; "holds" are
// the cuts where it is told as written, and "note" says how it differs in the others. Bodies may contain <i>.
export type Cut = { id: string; year: number; min: number; name: string; short: string }
export type Fact = {
  at: Record<string, number>
  holds: string[]
  note: Record<string, string>
  cat: { label: string; up: string }
  slug: string
  title: string
  body: string
  sources: [string, string][]
  spoiler: boolean
  disputed: boolean
  knew: number
}
export type FactBook = { cuts: Cut[]; facts: Fact[] }

// A list, as on Letterboxd: a name, a note and titles in order, numbered when ranked. The members' lists come from
// the catalog (sample members in the sample catalog); yours live in the browser (MyList).
export type ListSummary = {
  id: string
  name: string
  desc: string
  by: { name: string; hue: number }
  ranked: boolean
  count: number
  likes: number
  posters: TitleSummary[] // the first five, for the card
}
export type ListDetail = ListSummary & { items: TitleSummary[] }

// What the browser keeps of a title for your diary and profile: enough to draw it without asking the catalog again.
export type Snap = Pick<TitleSummary, 'kind' | 'key' | 'title' | 'label' | 'year' | 'poster' | 'accent'> & { facts: number; colors: [string, string] }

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
  stats: Stats | null
  reviews: Review[]
  book: FactBook | null
  lists: ListSummary[] // members' lists with this title
}

// Your activity, as the browser keeps it until accounts arrive. Titles are keyed "kind:key" (refOf).
// Text is kept in both languages when we wrote it (the sample member's notes) and as written when you did.
export type Text = string | Record<Locale, string>
// A diary entry: date, time, the cut you watched, rating, like, rewatch, review and whether the review spoils.
export type Entry = { id: string; ref: string; date: string; tm?: string; cut?: string; r?: number; l?: 1; rw?: 1; text?: Text; sp?: 1 }
// What you did with a title: watched, rated, and when you liked it and added it to your watchlist (newest first;
// the sample member's older ones are 1).
export type MyTitle = { t: Snap; w?: 1; l?: number; r?: number; wl?: number }
// The profile a first visit starts with in the sample catalog. "watched" counts the films watched before this diary
// that it does not list; the titles it does list are counted as they are marked.
export type MyProfile = { name: string; handle: string; city: Text; bio: Text; hue: number; watched: number; thisYear: number; following: number; followers: number }
// Your list: titles by ref, in order. The sample member's are written in both languages.
export type MyList = { id: string; name: Text; desc?: Text; ranked?: 1; items: string[]; created: number; updated: number }
export type MySeed = { profile: MyProfile | null; films: Record<string, MyTitle>; diary: Entry[]; favs: string[]; lists: MyList[] }

export type HomeData = {
  featured: TitleDetail[]
  popular: TitleSummary[]
  friends: { item: TitleSummary; by: { name: string; hue: number }; rating: number }[]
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
  // A first visit's diary and profile: the sample member's in the sample catalog, empty with TMDB.
  seed(locale: Locale): Promise<MySeed>
  // Short names of the cuts of every title with facts, by "kind:key" and cut id, for the diary.
  cutNames(locale: Locale): Promise<Record<string, Record<string, string>>>
  // The members' lists, most liked first, and one list with its titles.
  lists(locale: Locale): Promise<ListSummary[]>
  list(id: string, locale: Locale): Promise<ListDetail | null>
}
