'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import type { Locale } from '@/i18n/config'
import { personHref, titleHref } from '@/lib/catalog/links'
import type { SearchResult } from '@/lib/catalog/types'

import { Icon } from './Icon'
import { Poster } from './Poster'

type Labels = { search: string; titles: string; people: string; all: string; none: string }

// Search box in the header. Open on wide screens, widening a little on click. On phones, and once the film
// title moves into the header, only the icon shows; clicking opens the box, which turns back into the icon when left empty.
// While typing, the first results appear below; arrow keys select, Enter opens the selection or all results.
// Hidden on the search page, which has its own large box.
export function HeaderSearch({ locale, labels }: { locale: Locale; labels: Labels }) {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  // The suggestions show only while the box has focus; clicking elsewhere hides them and keeps the text.
  const [focused, setFocused] = useState(false)
  const [value, setValue] = useState('')
  const [found, setFound] = useState<{ q: string; result: SearchResult } | null>(null)
  const [active, setActive] = useState(-1)
  const [page, setPage] = useState(pathname)
  const input = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const request = useRef<AbortController>(undefined)
  // Moving to another page closes and clears the box.
  if (page !== pathname) {
    setPage(pathname)
    setOpen(false)
    setValue('')
    setFound(null)
    setActive(-1)
  }
  useEffect(() => {
    if (open) input.current?.focus()
  }, [open])
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      request.current?.abort()
    },
    [],
  )
  if (pathname === `/${locale}/search`) return null

  const query = value.trim()
  const result = found && found.q === query ? found.result : null
  const links = result ? [...result.titles.map((t) => titleHref(locale, t)), ...result.people.map((p) => personHref(locale, p))] : []
  const all = `/${locale}/search?q=${encodeURIComponent(query)}`
  const listed = open && focused && query.length > 0 && result !== null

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
    <form
      className={`srch glass${open ? ' is-open' : ''}`}
      role="search"
      action={`/${locale}/search`}
      onSubmit={(e) => {
        e.preventDefault()
        if (active >= 0 && links[active]) router.push(links[active])
        else if (query) router.push(all)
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
        aria-controls="srch-pop"
        aria-autocomplete="list"
        aria-activedescendant={listed && active >= 0 ? `srch-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        onChange={(e) => {
          setValue(e.target.value)
          suggest(e.target.value.trim())
        }}
        onFocus={() => {
          setOpen(true)
          setFocused(true)
        }}
        onBlur={() => {
          setFocused(false)
          if (!value.trim()) setOpen(false)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setValue('')
            setFound(null)
            setOpen(false)
            e.currentTarget.blur()
          } else if (e.key === 'ArrowDown' && links.length) {
            e.preventDefault()
            setActive((a) => Math.min(a + 1, links.length - 1))
          } else if (e.key === 'ArrowUp' && links.length) {
            e.preventDefault()
            setActive((a) => Math.max(a - 1, -1))
          }
        }}
      />
      <button className="srch-open" type="button" aria-label={labels.search} onClick={() => setOpen(true)} />
      {listed && (
        // Keep focus in the box on mouse down; otherwise the list closes before the click lands.
        // The listbox holds only the options (in two named groups); the arrow keys move through them, so Tab skips them.
        <div className="srch-pop" onMouseDown={(e) => e.preventDefault()}>
          <div id="srch-pop" role="listbox" aria-label={labels.search}>
            {result.titles.length > 0 && (
              <div role="group" aria-label={labels.titles}>
                <p className="srch-head" aria-hidden="true">
                  {labels.titles}
                </p>
                {result.titles.map((t, i) => (
                  <Link key={`${t.kind}-${t.key}`} id={`srch-${i}`} href={links[i]} className="srch-item" role="option" aria-selected={active === i} tabIndex={-1}>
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
                    <Link key={p.key} id={`srch-${i}`} href={links[i]} className="srch-item" role="option" aria-selected={active === i} tabIndex={-1}>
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
            <Link className="srch-all" href={all} tabIndex={-1}>
              {labels.all}
            </Link>
          ) : (
            <p className="srch-none" role="status">
              {labels.none}
            </p>
          )}
        </div>
      )}
    </form>
  )
}
