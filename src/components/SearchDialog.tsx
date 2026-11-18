'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import type { Locale } from '@/i18n/config'
import { personHref, titleHref } from '@/lib/catalog/links'
import type { SearchResult } from '@/lib/catalog/types'

import { Icon } from './Icon'
import { returnFocus, useEscape, useInertBackground } from './Modal'
import { Poster } from './Poster'

type Labels = { search: string; titles: string; people: string; all: string; none: string; close: string }

// Opens the search dialog from anywhere: the rail, the tab bar or the "/" key.
export const openSearch = () => window.dispatchEvent(new Event('pj:search'))

// Search dialog. As on Apple TV, search lives in the navigation. While typing, the first titles and people appear
// under the box; arrow keys select, Enter opens the selection or all results, Escape closes and returns focus.
// On the search page itself, which has its own large box, the same buttons focus that box instead.
export function SearchDialog({ locale, labels }: { locale: Locale; labels: Labels }) {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [found, setFound] = useState<{ q: string; result: SearchResult } | null>(null)
  const [active, setActive] = useState(-1)
  const [page, setPage] = useState(pathname)
  const input = useRef<HTMLInputElement>(null)
  const closer = useRef<HTMLButtonElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(false)
  const opener = useRef<HTMLElement | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const request = useRef<AbortController>(undefined)
  // Moving to another page closes the dialog and clears it.
  if (page !== pathname) {
    setPage(pathname)
    setOpen(false)
    setValue('')
    setFound(null)
    setActive(-1)
  }
  const searchPage = `/${locale}/search`
  useEffect(() => {
    const show = () => {
      if (pathname === searchPage) return document.querySelector<HTMLInputElement>('.ph .field input')?.focus()
      opener.current = document.activeElement as HTMLElement | null
      setOpen(true)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')) return
      // Not over another dialog (log, story card).
      if (document.querySelector('[aria-modal="true"]')) return
      e.preventDefault()
      show()
    }
    window.addEventListener('pj:search', show)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pj:search', show)
      document.removeEventListener('keydown', onKey)
    }
  }, [pathname, searchPage])
  const close = () => {
    clearTimeout(timer.current)
    request.current?.abort()
    setOpen(false)
    setValue('')
    setFound(null)
    setActive(-1)
  }
  useInertBackground(overlay, open)
  useEscape(close, open)
  // Opening focuses the box; closing gives focus back to what opened the dialog, once the page is no longer inert.
  useEffect(() => {
    if (open) {
      wasOpen.current = true
      input.current?.focus()
    } else if (wasOpen.current) {
      wasOpen.current = false
      returnFocus(opener.current)
    }
  }, [open])
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      request.current?.abort()
    },
    [],
  )
  if (!open) return null

  const query = value.trim()
  const result = found && found.q === query ? found.result : null
  const links = result ? [...result.titles.map((t) => titleHref(locale, t)), ...result.people.map((p) => personHref(locale, p))] : []
  const all = `${searchPage}?q=${encodeURIComponent(query)}`
  const listed = query.length > 0 && result !== null

  // Suggestions load when typing pauses; a new request cancels the previous one.
  const suggest = (q: string) => {
    clearTimeout(timer.current)
    request.current?.abort()
    if (!q) return
    timer.current = setTimeout(async () => {
      const controller = new AbortController()
      request.current = controller
      try {
        const res = await fetch(`/${locale}/search/suggest?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        if (res.ok) {
          setFound({ q, result: (await res.json()) as SearchResult })
          setActive(-1)
        }
      } catch {
        // Cancelled or failed request: no suggestions; Enter still goes to all results.
      }
    }, 200)
  }

  return (
    <div ref={overlay} className="ov" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        className="panel"
        role="dialog"
        aria-modal="true"
        aria-label={labels.search}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === 'Tab') {
            // Focus stays in the dialog: the box and the close button.
            e.preventDefault()
            ;(document.activeElement === input.current ? closer.current : input.current)?.focus()
          }
        }}
      >
        <div className="srch-box">
          <form
            className="field"
            role="search"
            action={searchPage}
            onSubmit={(e) => {
              e.preventDefault()
              // Closed here as well as on leaving the page: the pick may be the page you are on.
              if (active >= 0 && links[active]) router.push(links[active])
              else if (query) router.push(all)
              else return
              close()
            }}
          >
            <Icon name="search" />
            <input
              ref={input}
              type="search"
              name="q"
              value={value}
              placeholder={labels.search}
              aria-label={labels.search}
              role="combobox"
              aria-expanded={listed}
              aria-controls="srch-list"
              aria-autocomplete="list"
              aria-activedescendant={listed && active >= 0 ? `srch-${active}` : undefined}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              onChange={(e) => {
                setValue(e.target.value)
                suggest(e.target.value.trim())
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && links.length) {
                  e.preventDefault()
                  setActive((a) => Math.min(a + 1, links.length - 1))
                } else if (e.key === 'ArrowUp' && links.length) {
                  e.preventDefault()
                  setActive((a) => Math.max(a - 1, -1))
                }
              }}
            />
          </form>
          <button ref={closer} className="x glass" type="button" aria-label={labels.close} onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {listed && (
          // Keep focus in the box on mouse down, so the click lands. The listbox holds only the options, in two
          // named groups; the arrow keys move through them, so Tab skips them.
          <div className="srch-pop" onMouseDown={(e) => e.preventDefault()}>
            <div id="srch-list" role="listbox" aria-label={labels.search}>
              {result.titles.length > 0 && (
                <div role="group" aria-label={labels.titles}>
                  <p className="srch-head" aria-hidden="true">
                    {labels.titles}
                  </p>
                  {result.titles.map((t, i) => (
                    <Link
                      key={`${t.kind}-${t.key}`}
                      id={`srch-${i}`}
                      href={links[i]}
                      className="srch-item"
                      role="option"
                      aria-selected={active === i}
                      tabIndex={-1}
                      onClick={close}
                    >
                      <Poster poster={t.poster} sizes="30px" />
                      <span>
                        <b>{t.title}</b>
                        <small>{t.year}</small>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
              {result.people.length > 0 && (
                <div role="group" aria-label={labels.people}>
                  <p className="srch-head" aria-hidden="true">
                    {labels.people}
                  </p>
                  {result.people.map((p, j) => {
                    const i = result.titles.length + j
                    return (
                      <Link key={p.key} id={`srch-${i}`} href={links[i]} className="srch-item" role="option" aria-selected={active === i} tabIndex={-1} onClick={close}>
                        <span className="srch-dot" aria-hidden="true">
                          <Icon name="user" />
                        </span>
                        <span>
                          <b>{p.name}</b>
                          {p.known && <small>{p.known}</small>}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
            {links.length > 0 ? (
              <Link className="srch-all" href={all} tabIndex={-1} onClick={close}>
                {labels.all}
              </Link>
            ) : (
              <p className="srch-none" role="status">
                {labels.none}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
