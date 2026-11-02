import Link from 'next/link'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'

import { Icon } from './Icon'
import { Menu } from './Menu'
import { Reel } from './Reel'

// Sade başlık: logo, arama ve menü. Cam yalnızca kontrollerde.
// Film sayfasında kaydırınca film adı logonun yerine geçer (hd-title, HeaderScroll doldurur).
export function Header({ locale, t }: { locale: Locale; t: Dictionary }) {
  return (
    <header className="hd">
      <div className="wrap hd-in">
        <Link className="logo" href={`/${locale}`} aria-label={t.home}>
          <Reel />
          <span className="wm">PROJECTIONIST</span>
          <span className="hd-title" id="hd-title" aria-hidden="true" />
        </Link>
        <Link className="srch glass" href={`/${locale}/search`} aria-label={t.search}>
          <Icon name="search" />
          <span>{t.search}</span>
        </Link>
        <Menu locale={locale} t={t} />
      </div>
    </header>
  )
}
