'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'

import { Icon } from './Icon'

// Yazarken sonuçlar kendiliğinden gelir; adres ?q= ile güncellenir, böylece arama paylaşılabilir.
// JavaScript yoksa form aynı adrese normal GET isteğiyle gider.
export function SearchBox({ initial, label, placeholder }: { initial: string; label: string; placeholder: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const [value, setValue] = useState(initial)
  const [pending, start] = useTransition()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const go = (q: string) => {
    clearTimeout(timer.current)
    const query = q.trim()
    start(() => router.replace(query ? `${pathname}?q=${encodeURIComponent(query)}` : pathname, { scroll: false }))
  }
  return (
    <form
      className="field"
      role="search"
      action={pathname}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault()
        go(value)
      }}
    >
      <Icon name="search" />
      <input
        type="search"
        name="q"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        autoFocus
        onChange={(e) => {
          const v = e.target.value
          setValue(v)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => go(v), 300)
        }}
      />
    </form>
  )
}
