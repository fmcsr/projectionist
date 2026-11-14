import Link from 'next/link'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'

import { LangSwitch } from './Nav'
import { Reel } from './Reel'

// Header. On phones: the logo and the language switch (the rest is in the tab bar). On wide screens the logo and the
// language live in the rail, so the header only carries the film title, which moves in as you scroll a film page
// (hd-title, filled by HeaderScroll).
export function Header({ locale, t }: { locale: Locale; t: Dictionary }) {
  return (
    <header className="hd">
      <div className="hd-in">
        <Link className="logo" href={`/${locale}`} aria-label={t.home}>
          <Reel />
          <span className="wm">PROJECTIONIST</span>
        </Link>
        <span className="hd-title" id="hd-title" aria-hidden="true" />
        <LangSwitch locale={locale} label={t.language} />
      </div>
    </header>
  )
}
