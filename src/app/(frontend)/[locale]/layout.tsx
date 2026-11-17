import type { Metadata } from 'next'
import { Archivo, JetBrains_Mono } from 'next/font/google'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { Fab } from '@/components/Fab'
import { Header } from '@/components/Header'
import { HeaderScroll } from '@/components/HeaderScroll'
import { LogDialog } from '@/components/LogDialog'
import { MeInit } from '@/components/MeInit'
import { Rail, TabBar } from '@/components/Nav'
import { SampleSprite } from '@/components/SampleSprite'
import { SearchDialog } from '@/components/SearchDialog'
import { Toaster } from '@/components/Toaster'
import { intlLocale, isLocale, locales } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { labelsFor } from '@/i18n/labels'
import { catalog } from '@/lib/catalog'

import '../globals.css'

// Archivo with its width axis (headings at 125% width); JetBrains Mono for timecodes and labels.
const archivo = Archivo({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--f-archivo', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin', 'latin-ext'], variable: '--f-mono', display: 'swap' })

type Props = { children: ReactNode; params: Promise<{ locale: string }> }

// Only the languages are prerendered. Do not set dynamicParams = false here: Next applies it to child pages too,
// and every film URL that was not prerendered would 404. An invalid language is handled below with notFound.
export const generateStaticParams = () => locales.map((locale) => ({ locale }))

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const { locale } = await params
  return {
    title: { default: 'Projectionist', template: '%s · Projectionist' },
    description:
      locale === 'tr'
        ? 'Filmler, diziler ve sahnelerine bağlı, kaynağıyla doğrulanmış hap bilgiler.'
        : 'Films, series and verified, sourced facts tied to their scenes.',
  }
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const nav = {
    home: t.home,
    homeNav: t.homeNav,
    searchNav: t.searchNav,
    films: t.films,
    series: t.series,
    diary: t.diary,
    lists: t.listsNav,
    profile: t.profile,
    language: t.language,
    navLabel: t.navLabel,
    back: t.back,
  }
  const upper = (s: string) => s.toLocaleUpperCase(intlLocale(locale))
  return (
    // data-catalog: your diary is kept per catalog in this browser (src/lib/me.ts).
    <html lang={locale} className={`${archivo.variable} ${mono.variable}`} data-catalog={catalog().name}>
      <body>
        {catalog().name === 'sample' && <SampleSprite />}
        <Header locale={locale} t={t} />
        <Rail locale={locale} t={nav} />
        <main id="main" tabIndex={-1}>
          <div className="light" aria-hidden="true">
            <i className="l1" />
            <i className="l2" />
            <i className="l3" />
          </div>
          {children}
        </main>
        <TabBar locale={locale} t={nav} />
        <Fab label={t.logFab} />
        <LogDialog locale={locale} labels={labelsFor(t, 'log')} />
        <SearchDialog
          locale={locale}
          labels={{ search: t.search, titles: upper(t.titlesFound), people: upper(t.peopleFound), all: t.allResults, none: t.noMatch, close: t.close }}
        />
        <Toaster />
        <HeaderScroll />
        <MeInit locale={locale} />
      </body>
    </html>
  )
}
