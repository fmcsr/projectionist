'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { type Locale, locales } from '@/i18n/config'

import { Icon, type IconName } from './Icon'
import { Reel } from './Reel'
import { openSearch } from './SearchDialog'

export type NavLabels = {
  home: string
  homeNav: string
  searchNav: string
  films: string
  series: string
  diary: string
  lists: string
  profile: string
  language: string
  navLabel: string
  back: string
}

const NAMES: Record<Locale, string> = { tr: 'Türkçe', en: 'English' }

// Navigation in Apple TV's arrangement: a rail on the left on wide screens, a tab bar at the bottom on phones.
// The tab bar leaves out Lists, which phones reach from the profile and the home page.
function places(locale: Locale, t: NavLabels) {
  return [
    { id: 'home', href: `/${locale}`, icon: 'home' as IconName, label: t.homeNav },
    { id: 'films', href: `/${locale}/films`, icon: 'film' as IconName, label: t.films },
    { id: 'series', href: `/${locale}/series`, icon: 'tv' as IconName, label: t.series },
    { id: 'diary', href: `/${locale}/diary`, icon: 'book' as IconName, label: t.diary },
    { id: 'lists', href: `/${locale}/lists`, icon: 'list' as IconName, label: t.lists, rail: true },
    { id: 'profile', href: `/${locale}/profile`, icon: 'user' as IconName, label: t.profile },
  ]
}

// Where you are: a film page counts as Films, a series page as Series.
function useHere(locale: Locale) {
  const path = usePathname()
  if (path === `/${locale}`) return 'home'
  for (const id of ['films', 'series', 'diary', 'lists', 'profile']) if (path.startsWith(`/${locale}/${id}`)) return id
  if (path.startsWith(`/${locale}/film/`)) return 'films'
  return ''
}

// The same page in the other language: /tr/... ↔ /en/...
function useSwap() {
  const path = usePathname()
  return (l: Locale) => path.replace(/^\/(tr|en)(?=\/|$)/, `/${l}`) || `/${l}`
}

// Language on phones, in the header: TR | EN.
export function LangSwitch({ locale, label }: { locale: Locale; label: string }) {
  const swap = useSwap()
  return (
    <div className="lang" role="group" aria-label={label}>
      {locales.map((l) => (
        <Link key={l} href={swap(l)} hrefLang={l} aria-current={l === locale ? 'true' : undefined} aria-label={NAMES[l]}>
          {l.toUpperCase()}
        </Link>
      ))}
    </div>
  )
}

// The rail: a small glass card that widens under the pointer, or when the keyboard moves into it, to show the names.
// Language is one of its places: it opens a small card beside the rail with the two languages.
export function Rail({ locale, t }: { locale: Locale; t: NavLabels }) {
  const here = useHere(locale)
  const swap = useSwap()
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const [top, setTop] = useState(0)
  const [page, setPage] = useState(path)
  const button = useRef<HTMLButtonElement>(null)
  const card = useRef<HTMLDivElement>(null)
  // Moving to another page closes the card.
  if (page !== path) {
    setPage(path)
    setOpen(false)
  }
  useEffect(() => {
    if (!open) return
    card.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus()
    const onDown = (e: PointerEvent) => {
      if (!card.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <>
      <nav className={`rail${open ? ' is-open' : ''}`} aria-label={t.navLabel}>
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
        <button
          ref={button}
          className="ri"
          type="button"
          aria-haspopup="true"
          aria-expanded={open}
          aria-controls="lang-card"
          onClick={() => {
            setTop(button.current?.getBoundingClientRect().top ?? 0)
            setOpen((v) => !v)
          }}
        >
          <Icon name="globe" />
          <span>
            {t.language}
            <small>{locale.toUpperCase()}</small>
          </span>
        </button>
      </nav>
      {open && (
        <div ref={card} className="lang-card" id="lang-card" role="group" aria-label={t.language} style={{ top }}>
          {locales.map((l) => (
            <Link key={l} href={swap(l)} hrefLang={l} aria-current={l === locale ? 'true' : undefined} onClick={() => setOpen(false)}>
              <b>{l.toUpperCase()}</b>
              {NAMES[l]}
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

export function TabBar({ locale, t }: { locale: Locale; t: NavLabels }) {
  const here = useHere(locale)
  return (
    <nav className="tabbar" aria-label={t.navLabel}>
      {places(locale, t)
        .filter((p) => !p.rail)
        .map((p) => (
          <Link key={p.id} href={p.href} aria-current={p.id === here ? 'page' : undefined}>
            <Icon name={p.icon} />
            <span>{p.label}</span>
          </Link>
        ))}
      <button type="button" onClick={openSearch}>
        <Icon name="search" />
        <span>{t.searchNav}</span>
      </button>
    </nav>
  )
}

// The pages visited in this tab: moving to a page adds it, going back (this button or the browser's) removes the
// last one. The back button goes back only while there is a page of the site to go back to.
const trail: string[] = []
function track(path: string) {
  if (trail[trail.length - 1] === path) return
  if (trail[trail.length - 2] === path) trail.pop()
  else trail.push(path)
}

// Back button in the header on title, person, list and search pages. After moving within the site it goes back a
// page; on a page opened directly it goes to its section instead (a film to Films, a series to Series, a list to
// Lists, Lists to the profile, the rest to home). Phones reach lists from the profile, so they need the way back.
export function BackButton({ locale, label }: { locale: Locale; label: string }) {
  const path = usePathname()
  const router = useRouter()
  useEffect(() => track(path), [path])
  if (!/^\/(tr|en)\/((film|series|person|lists)\/[^/]+|lists|search)$/.test(path)) return null
  const section = path.includes('/film/')
    ? `/${locale}/films`
    : path.includes('/series/')
      ? `/${locale}/series`
      : path.includes('/lists/')
        ? `/${locale}/lists`
        : path.endsWith('/lists')
          ? `/${locale}/profile`
          : `/${locale}`
  return (
    <button
      // The lists page is in the rail on wide screens; only phones need a way back from it.
      className={path.endsWith('/lists') ? 'bk glass bk-phone' : 'bk glass'}
      type="button"
      aria-label={label}
      onClick={() => (trail.length > 1 ? router.back() : router.push(section))}
    >
      <Icon name="left" />
    </button>
  )
}
