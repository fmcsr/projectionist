import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { TitleView, titleMetadata } from '@/components/views/TitleView'
import { isLocale } from '@/i18n/config'

type Props = { params: Promise<{ locale: string; key: string }> }

// Önceden üretilen sayfa yok: her adres ilk istekte üretilir ve önbelleğe girer (TMDB verisinin yenilenme süresiyle).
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
