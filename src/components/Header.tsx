import Link from 'next/link'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'

import { Icon } from './Icon'
import { Menu } from './Menu'
import { Reel } from './Reel'

// Sade başlık: logo, arama ve menü. Cam yalnızca kontrollerde.
export function Header({ locale, t }: { locale: Locale; t: Dictionary }) {
  return (
    <header className="hd">
      <div className="wrap hd-in">
        <Link className="logo" href={`/${locale}`} aria-label={t.home}>
          <Reel />
          <span className="wm">PROJECTIONIST</span>
        </Link>
        <button className="srch glass" type="button" disabled title={t.soon} aria-label={`${t.search} (${t.soon})`}>
          <Icon name="search" />
          <span>{t.search}</span>
        </button>
        <Menu locale={locale} t={t} />
      </div>
    </header>
  )
}
