export const locales = ['tr', 'en'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'tr'

export const isLocale = (value: string): value is Locale => (locales as readonly string[]).includes(value)

// Tarih ve sayı biçimleri için.
export const intlLocale = (locale: Locale) => (locale === 'tr' ? 'tr-TR' : 'en-GB')

// TMDB'den veri isterken kullanılan dil kodu.
export const tmdbLanguage = (locale: Locale) => (locale === 'tr' ? 'tr-TR' : 'en-US')
