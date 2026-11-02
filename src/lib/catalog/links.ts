import type { Locale } from '@/i18n/config'

import type { Kind, PersonRef, TitleSummary } from './types'

// Adresler hem sunucuda hem tarayıcıda kullanılır; bu yüzden katalog kaynağından ayrı.
export const kindPath = (kind: Kind) => (kind === 'tv' ? 'series' : 'film')
export const titleHref = (locale: Locale, t: Pick<TitleSummary, 'kind' | 'key'>) => `/${locale}/${kindPath(t.kind)}/${t.key}`
export const personHref = (locale: Locale, p: Pick<PersonRef, 'key'>) => `/${locale}/person/${p.key}`
