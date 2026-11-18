import type { Locale } from '@/i18n/config'

import type { Kind, PersonRef, TitleSummary } from './types'

// URLs are used on the server and in the browser, so they live apart from the catalog sources.
export const kindPath = (kind: Kind) => (kind === 'tv' ? 'series' : 'film')
export const titleHref = (locale: Locale, t: Pick<TitleSummary, 'kind' | 'key'>) => `/${locale}/${kindPath(t.kind)}/${t.key}`
export const watchHref = (locale: Locale, t: Pick<TitleSummary, 'kind' | 'key'>) => `${titleHref(locale, t)}/watch`
export const personHref = (locale: Locale, p: Pick<PersonRef, 'key'>) => `/${locale}/person/${p.key}`
