import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Footer } from '@/components/Footer'
import { ProfileView } from '@/components/views/ProfileView'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { labelsFor } from '@/i18n/labels'
import { catalog } from '@/lib/catalog'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  return { title: getDictionary(locale).profile, robots: { index: false } }
}

// Profile: your numbers, your archive shelf, favorites and watchlist.
export default async function ProfilePage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  return (
    <div className="page">
      <div className="wrap">
        <ProfileView locale={locale} labels={labelsFor(t, 'profile')} listLabels={labelsFor(t, 'lists')} />
        <Footer t={t} sample={catalog().name === 'sample'} />
      </div>
    </div>
  )
}
