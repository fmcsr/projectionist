import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Edge } from '@/components/Edge'
import { Footer } from '@/components/Footer'
import { MemberListCard } from '@/components/ListCard'
import { MyLists } from '@/components/Lists'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { labelsFor } from '@/i18n/labels'
import { catalog } from '@/lib/catalog'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  return { title: getDictionary(locale).listsNav, alternates: { canonical: `/${locale}/lists`, languages: { tr: '/tr/lists', en: '/en/lists' } } }
}

// Lists: yours (in this browser) and the members' most liked.
export default async function ListsPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const labels = labelsFor(t, 'lists')
  const source = catalog()
  const popular = await source.lists(locale)
  return (
    <div className="page">
      <div className="wrap">
        <div className="dh">
          <h1>{t.listsNav}</h1>
        </div>
        <MyLists locale={locale} labels={labels} n={31} />
        {popular.length > 0 && (
          <section className="sec">
            <Edge n={33} />
            <div className="sh">
              <h2>{t.popularLists}</h2>
            </div>
            <div className="lgrid">
              {popular.map((l) => (
                <MemberListCard key={l.id} l={l} locale={locale} labels={labels} />
              ))}
            </div>
          </section>
        )}
        <Footer t={t} sample={source.name === 'sample'} />
      </div>
    </div>
  )
}
