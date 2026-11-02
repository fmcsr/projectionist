'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { type Locale, locales } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'

import { Icon } from './Icon'

// Menu: navigation and language. Pages that are not built yet show as "soon".
export function Menu({ locale, t }: { locale: Locale; t: Dictionary }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // The same page in the other language: /tr/... ↔ /en/...
  const swap = (l: Locale) => pathname.replace(/^\/(tr|en)(?=\/|$)/, `/${l}`) || `/${l}`
  const soon = (icon: 'book' | 'user', label: string) => (
    <span className="off" aria-disabled="true">
      <Icon name={icon} />
      {label}
      <small>{t.soon}</small>
    </span>
  )

  return (
    <>
      <button
        ref={button}
        className="mbtn glass"
        type="button"
        aria-label={t.menu}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="menu" />
      </button>
      {open && (
        <div ref={box} className="menu" id="menu" onClick={(e) => (e.target as Element).closest('a') && setOpen(false)}>
          <Link href={`/${locale}`}>
            <Icon name="film" />
            {t.films}
          </Link>
          <Link href={`/${locale}/series`}>
            <Icon name="tv" />
            {t.series}
          </Link>
          {soon('book', t.diary)}
          {soon('user', t.profile)}
          <hr />
          <div className="lang" role="group" aria-label={t.language}>
            {locales.map((l) => (
              <Link key={l} href={swap(l)} aria-current={l === locale} hrefLang={l}>
                {l === 'tr' ? 'Türkçe' : 'English'}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
