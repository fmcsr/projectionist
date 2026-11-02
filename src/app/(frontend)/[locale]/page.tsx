import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HomeView } from '@/components/views/HomeView'
import { isLocale } from '@/i18n/config'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  return { alternates: { canonical: `/${locale}`, languages: { tr: '/tr', en: '/en' } } }
}

// Ana sayfa: filmler.
export default async function FilmsHome({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return <HomeView kind="movie" locale={locale} />
}
