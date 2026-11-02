import 'server-only'

import { cache } from 'react'

import type { Locale } from '@/i18n/config'

import { sampleSource } from './sample'
import { tmdbSource } from './tmdb'
import type { CatalogSource, Kind } from './types'

// TMDB anahtarı varsa gerçek katalog, yoksa tasarım prototipindeki örnek katalog.
export const catalog = (): CatalogSource => (process.env.TMDB_READ_TOKEN ? tmdbSource : sampleSource)

// Sayfa ve meta verisi aynı yapımı ister; istek boyunca bir kez getirilir.
export const getTitle = cache((kind: Kind, key: string, locale: Locale) => catalog().title(kind, key, locale))
export const getPerson = cache((key: string, locale: Locale) => catalog().person(key, locale))
