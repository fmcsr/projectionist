'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import type { Locale } from '@/i18n/config'

import { Icon } from './Icon'

// Üst şeritteki arama kutusu. Geniş ekranda açık durur, tıklayınca biraz genişler. Telefonda ve film adı
// şeride yerleştiğinde yalnızca simge görünür; tıklayınca kutu açılır, boş bırakılınca simgeye döner.
// Enter sonuçlar sayfasına götürür. Arama sayfasının kendi büyük kutusu olduğu için orada gösterilmez.
export function HeaderSearch({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [page, setPage] = useState(pathname)
  const input = useRef<HTMLInputElement>(null)
  // Başka sayfaya geçince kutu kapanır ve boşalır.
  if (page !== pathname) {
    setPage(pathname)
    setOpen(false)
    setValue('')
  }
  useEffect(() => {
    if (open) input.current?.focus()
  }, [open])
  if (pathname === `/${locale}/search`) return null
  return (
    <form
      className={`srch glass${open ? ' is-open' : ''}`}
      role="search"
      action={`/${locale}/search`}
      onSubmit={(e) => {
        e.preventDefault()
        const q = value.trim()
        if (q) router.push(`/${locale}/search?q=${encodeURIComponent(q)}`)
      }}
    >
      <Icon name="search" />
      <input
        ref={input}
        type="search"
        name="q"
        value={value}
        placeholder={label}
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => !value.trim() && setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setValue('')
            setOpen(false)
            e.currentTarget.blur()
          }
        }}
      />
      <button className="srch-open" type="button" aria-label={label} onClick={() => setOpen(true)} />
    </form>
  )
}
