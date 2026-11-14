import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HomeView } from '@/components/views/HomeView'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  return { title: getDictionary(locale).films, alternates: { canonical: `/${locale}/films`, languages: { tr: '/tr/films', en: '/en/films' } } }
}

// Films: the home page's arrangement with films only.
export default async function FilmsHome({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <HomeView kind="movie" locale={locale} />
}
