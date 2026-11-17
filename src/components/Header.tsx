import Link from 'next/link'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'

import { BackButton, LangSwitch } from './Nav'
import { Reel } from './Reel'

// Header. On title, person and search pages it starts with a back button. On phones it carries the logo and the
// language; on wide screens those live in the rail, so the header only carries the back button and the film title,
// which moves in as you scroll a film page (hd-title, filled by HeaderScroll).
export function Header({ locale, t }: { locale: Locale; t: Dictionary }) {
  return (
    <header className="hd">
      <div className="hd-in">
        <BackButton locale={locale} label={t.back} />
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
