import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HomeView } from '@/components/views/HomeView'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  return { title: getDictionary(locale).series, alternates: { canonical: `/${locale}/series`, languages: { tr: '/tr/series', en: '/en/series' } } }
}

// Series: the home page's arrangement with series only.
export default async function SeriesHome({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <HomeView kind="tv" locale={locale} />
}
