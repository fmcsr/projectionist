import type { Locale } from '@/i18n/config'

// Katalog verisinin kaynaktan bağımsız biçimi. Sayfalar yalnızca bunu bilir; veri TMDB'den ya da örnek katalogdan gelir.
export type Kind = 'movie' | 'tv'

export type Palette = { bg: string; surface: string; tint: string; fg: string; paper: string; accent: string; ink: string; title?: string }

// Işık ve sinyal renkleri: film sayfasında filmin renklerinden, diğer sayfalarda lacivert.
export type Theme = { c1: string; c2: string; c3: string; mark: string; sig: string; onsig: string; surf: string; surf2: string }

// Kendi afiş çizimimiz (örnek katalog). art null ise Jaws'ın katmanlı afişidir.
export type Drawing = { art: string | null; palette: Palette; title: string; titleSize: string; wide: boolean; sub: string; bill: string }

export type Poster = { type: 'image'; src: string } | { type: 'drawing'; drawing: Drawing }

export type TitleSummary = {
  kind: Kind
  key: string // adresteki parça: TMDB'de "78-blade-runner", örnek katalogda "bladerunner"
  title: string
  label: string // afiş etiketi: metnin diline göre büyük harf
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
  makers: PersonRef[] // filmde yönetmenler, dizide yaratıcılar
  runtime: number | null
  years: string
  backdrop: { type: 'image'; src: string } | { type: 'drawing'; art: string | null; palette: Palette } | null
  theme: Theme
  rating: { average: number; count: number } | null
  cast: { person: PersonRef; role: string }[]
  crew: { role: string; text: string }[] // text yalnızca <i> içerebilir; Rich ile basılır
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
