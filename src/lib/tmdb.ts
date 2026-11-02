import 'server-only'

import { type Locale, tmdbLanguage } from '@/i18n/config'

// TMDB: film, dizi ve kişi verisi. Anahtar yoksa fonksiyonlar null döner; sayfalar bunu bir notla gösterir.
const BASE = 'https://api.themoviedb.org/3'
const IMAGES = 'https://image.tmdb.org/t/p'

export type TmdbMovie = {
  id: number
  title: string
  original_title: string
  original_language: string
  release_date: string
  poster_path: string | null
  backdrop_path: string | null
  overview: string
  vote_average: number
}

export type TmdbResult<T> = { ok: true; data: T } | { ok: false; reason: 'missing-token' | 'error' }

export const tmdbEnabled = () => Boolean(process.env.TMDB_READ_TOKEN)

async function tmdb<T>(path: string, params: Record<string, string>): Promise<TmdbResult<T>> {
  const token = process.env.TMDB_READ_TOKEN
  if (!token) return { ok: false, reason: 'missing-token' }
  const url = new URL(BASE + path)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, accept: 'application/json' },
      next: { revalidate: 3600 },
    })
    if (!res.ok) {
      console.error(`TMDB ${path}: ${res.status}`)
      return { ok: false, reason: 'error' }
    }
    return { ok: true, data: (await res.json()) as T }
  } catch (error) {
    console.error(`TMDB ${path}:`, error)
    return { ok: false, reason: 'error' }
  }
}

export const popularMovies = (locale: Locale) =>
  tmdb<{ results: TmdbMovie[] }>('/movie/popular', { language: tmdbLanguage(locale), page: '1' })

// Büyük harf: TMDB çeviri vermediyse ad özgün dilindedir; Türkçe kuralı (i → İ) yalnızca Türkçe adlara uygulanır.
export const upperTitle = (m: Pick<TmdbMovie, 'title' | 'original_title' | 'original_language'>, locale: Locale) =>
  m.title === m.original_title && m.original_language !== 'tr' ? m.title.toLocaleUpperCase('en-US') : m.title.toLocaleUpperCase(locale === 'tr' ? 'tr-TR' : 'en-US')

export const posterUrl = (path: string | null, size: 'w185' | 'w342' | 'w500' = 'w342') =>
  path ? `${IMAGES}/${size}${path}` : null
