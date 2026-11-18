import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { WatchView, watchMetadata } from '@/components/views/WatchView'
import { isLocale } from '@/i18n/config'

type Props = { params: Promise<{ locale: string; key: string }> }

// Rendered on first request, like the title page.
export const generateStaticParams = () => []

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, key } = await params
  return isLocale(locale) ? watchMetadata('tv', key, locale) : {}
}

export default async function SeriesWatchPage({ params }: Props) {
  const { locale, key } = await params
  if (!isLocale(locale)) notFound()
  return <WatchView kind="tv" keyParam={key} locale={locale} />
}
