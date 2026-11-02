import Link from 'next/link'

import { type Locale, intlLocale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'

import { HeaderSearch } from './HeaderSearch'
import { Menu } from './Menu'
import { Reel } from './Reel'

// Simple header: logo, search and menu. Glass only on controls.
// On film pages the film title replaces the wordmark on scroll (hd-title, filled by HeaderScroll).
export function Header({ locale, t }: { locale: Locale; t: Dictionary }) {
  return (
    <header className="hd">
      <div className="wrap hd-in">
        <Link className="logo" href={`/${locale}`} aria-label={t.home}>
          <Reel />
          <span className="wm">PROJECTIONIST</span>
        </Link>
        <span className="hd-title" id="hd-title" aria-hidden="true" />
        <HeaderSearch
          locale={locale}
          labels={{
            search: t.search,
            titles: t.titlesFound.toLocaleUpperCase(intlLocale(locale)),
            people: t.peopleFound.toLocaleUpperCase(intlLocale(locale)),
            all: t.allResults,
            none: t.noMatch,
          }}
        />
        <Menu locale={locale} t={t} />
      </div>
    </header>
  )
}
