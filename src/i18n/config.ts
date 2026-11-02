export const locales = ['tr', 'en'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'tr'

export const isLocale = (value: string): value is Locale => (locales as readonly string[]).includes(value)

// For date and number formats.
export const intlLocale = (locale: Locale) => (locale === 'tr' ? 'tr-TR' : 'en-GB')

// Language code used when requesting data from TMDB.
export const tmdbLanguage = (locale: Locale) => (locale === 'tr' ? 'tr-TR' : 'en-US')
