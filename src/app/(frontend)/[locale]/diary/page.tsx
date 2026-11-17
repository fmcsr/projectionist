import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Footer } from '@/components/Footer'
import { DiaryView } from '@/components/views/DiaryView'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { labelsFor } from '@/i18n/labels'
import { catalog } from '@/lib/catalog'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  // Your diary lives in your browser, so search engines have nothing to index here.
  return { title: getDictionary(locale).diary, robots: { index: false } }
}

// Diary: what you logged, as a log book, a table or a calendar.
export default async function DiaryPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const source = catalog()
  return (
    <div className="page">
      <div className="wrap">
        <DiaryView locale={locale} labels={labelsFor(t, 'diary')} cutNames={await source.cutNames(locale)} />
        <Footer t={t} sample={source.name === 'sample'} />
      </div>
    </div>
  )
}
