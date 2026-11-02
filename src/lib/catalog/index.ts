import 'server-only'

import { cache } from 'react'

import type { Locale } from '@/i18n/config'

import { sampleSource } from './sample'
import { tmdbSource } from './tmdb'
import type { CatalogSource, Kind } from './types'

// The real catalog when a TMDB key is set, otherwise the sample catalog from the design prototype.
export const catalog = (): CatalogSource => (process.env.TMDB_READ_TOKEN ? tmdbSource : sampleSource)

// The page and its metadata ask for the same title; it is fetched once per request.
export const getTitle = cache((kind: Kind, key: string, locale: Locale) => catalog().title(kind, key, locale))
export const getPerson = cache((key: string, locale: Locale) => catalog().person(key, locale))
