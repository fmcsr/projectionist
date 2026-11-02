import type { Metadata } from 'next'
import { Archivo, JetBrains_Mono } from 'next/font/google'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { Fab } from '@/components/Fab'
import { Header } from '@/components/Header'
import { HeaderScroll } from '@/components/HeaderScroll'
import { SampleSprite } from '@/components/SampleSprite'
import { Toaster } from '@/components/Toaster'
import { isLocale, locales } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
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
  return (
    <html lang={locale} className={`${archivo.variable} ${mono.variable}`}>
      <body>
        {catalog().name === 'sample' && <SampleSprite />}
        <Header locale={locale} t={t} />
        <main>
          <div className="light" aria-hidden="true">
            <i className="l1" />
            <i className="l2" />
            <i className="l3" />
          </div>
          {children}
        </main>
        <Fab label={t.logFab} soon={t.actionSoon} />
        <Toaster />
        <HeaderScroll />
      </body>
    </html>
  )
}
