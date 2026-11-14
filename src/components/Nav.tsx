'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { type Locale, locales } from '@/i18n/config'

import { Icon, type IconName } from './Icon'
import { Reel } from './Reel'
import { openSearch } from './SearchDialog'
import { toast } from './Toaster'

export type NavLabels = {
  home: string
  homeNav: string
  searchNav: string
  films: string
  series: string
  diary: string
  profile: string
  soon: string
  pagesSoon: string
  language: string
  navLabel: string
}

// Navigation in Apple TV's arrangement: a rail on the left on wide screens, a tab bar at the bottom on phones.
// Both hold the same places. Diary and profile arrive with accounts; until then they say when.
function places(locale: Locale, t: NavLabels) {
  return [
    { id: 'home', href: `/${locale}`, icon: 'home' as IconName, label: t.homeNav },
    { id: 'films', href: `/${locale}/films`, icon: 'film' as IconName, label: t.films },
    { id: 'series', href: `/${locale}/series`, icon: 'tv' as IconName, label: t.series },
  ]
}
const later = (t: NavLabels) => [
  { icon: 'book' as IconName, label: t.diary },
  { icon: 'user' as IconName, label: t.profile },
]

// Where you are: a film page counts as Films, a series page as Series.
function useHere(locale: Locale) {
  const path = usePathname()
  if (path === `/${locale}`) return 'home'
  if (path.startsWith(`/${locale}/film`)) return 'films'
  if (path.startsWith(`/${locale}/series`)) return 'series'
  return ''
}

// The same page in the other language: /tr/... ↔ /en/...
export function LangSwitch({ locale, label, full }: { locale: Locale; label: string; full?: boolean }) {
  const path = usePathname()
  const swap = (l: Locale) => path.replace(/^\/(tr|en)(?=\/|$)/, `/${l}`) || `/${l}`
  return (
    <div className={full ? 'rail-lang' : 'lang'} role="group" aria-label={label}>
      {locales.map((l) => (
        <Link key={l} href={swap(l)} hrefLang={l} aria-current={l === locale ? 'true' : undefined} aria-label={full ? undefined : l === 'tr' ? 'Türkçe' : 'English'}>
          {full ? (
            <>
              <b>{l.toUpperCase()}</b>
              <span>{l === 'tr' ? 'Türkçe' : 'English'}</span>
            </>
          ) : (
            l.toUpperCase()
          )}
        </Link>
      ))}
    </div>
  )
}

export function Rail({ locale, t }: { locale: Locale; t: NavLabels }) {
  const here = useHere(locale)
  return (
    <nav className="rail" aria-label={t.navLabel}>
      <Link className="rail-logo" href={`/${locale}`} aria-label={t.home}>
        <Reel />
        <span className="wm">PROJECTIONIST</span>
      </Link>
      <button className="ri" type="button" onClick={openSearch}>
        <Icon name="search" />
        <span>{t.searchNav}</span>
      </button>
      {places(locale, t).map((p) => (
        <Link key={p.id} className="ri" href={p.href} aria-current={p.id === here ? 'page' : undefined}>
          <Icon name={p.icon} />
          <span>{p.label}</span>
        </Link>
      ))}
      {later(t).map((p) => (
        <button key={p.label} className="ri is-soon" type="button" onClick={() => toast(t.pagesSoon)}>
          <Icon name={p.icon} />
          <span>
            {p.label}
            <small>{t.soon}</small>
          </span>
        </button>
      ))}
      <LangSwitch locale={locale} label={t.language} full />
    </nav>
  )
}

export function TabBar({ locale, t }: { locale: Locale; t: NavLabels }) {
  const here = useHere(locale)
  return (
    <nav className="tabbar" aria-label={t.navLabel}>
      {places(locale, t).map((p) => (
        <Link key={p.id} href={p.href} aria-current={p.id === here ? 'page' : undefined}>
          <Icon name={p.icon} />
          <span>{p.label}</span>
        </Link>
      ))}
      {later(t).map((p) => (
        <button key={p.label} className="is-soon" type="button" onClick={() => toast(t.pagesSoon)}>
          <Icon name={p.icon} />
          <span>{p.label}</span>
        </button>
      ))}
      <button type="button" onClick={openSearch}>
        <Icon name="search" />
        <span>{t.searchNav}</span>
      </button>
    </nav>
  )
}
