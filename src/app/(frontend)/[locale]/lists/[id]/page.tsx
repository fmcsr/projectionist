import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Footer } from '@/components/Footer'
import { MyListView } from '@/components/Lists'
import { ListView } from '@/components/views/ListView'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { labelsFor } from '@/i18n/labels'
import { catalog } from '@/lib/catalog'

type Props = { params: Promise<{ locale: string; id: string }> }

// Rendered on request: a member's list comes from the catalog; any other id is one of yours, kept in this browser.
export const generateStaticParams = () => []

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params
  if (!isLocale(locale)) return {}
  const list = await catalog().list(id, locale)
  if (!list) return { title: getDictionary(locale).listsNav, robots: { index: false } }
  return {
    title: list.name,
    description: list.desc || undefined,
    alternates: { canonical: `/${locale}/lists/${id}`, languages: { tr: `/tr/lists/${id}`, en: `/en/lists/${id}` } },
  }
}

export default async function ListPage({ params }: Props) {
  const { locale, id } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const labels = labelsFor(t, 'lists')
  const source = catalog()
  const list = await source.list(id, locale)
  return (
    <div className="page">
      <div className="wrap">
        {list ? <ListView list={list} locale={locale} labels={labels} /> : <MyListView id={id} locale={locale} labels={labels} />}
        <Footer t={t} sample={source.name === 'sample'} />
      </div>
    </div>
  )
}
