import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { TitleView, titleMetadata } from '@/components/views/TitleView'
import { isLocale } from '@/i18n/config'

type Props = { params: Promise<{ locale: string; key: string }> }

// Nothing is prerendered: each URL is rendered on first request and cached for as long as the TMDB data stays fresh.
export const generateStaticParams = () => []

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, key } = await params
  return isLocale(locale) ? titleMetadata('movie', key, locale) : {}
}

export default async function FilmPage({ params }: Props) {
  const { locale, key } = await params
  if (!isLocale(locale)) notFound()
  return <TitleView kind="movie" keyParam={key} locale={locale} />
}
