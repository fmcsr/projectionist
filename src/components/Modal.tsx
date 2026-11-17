'use client'

import { type KeyboardEvent, type ReactNode, type RefObject, useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { Icon } from './Icon'

const FOCUSABLE = 'a[href], button:not([disabled]), input, textarea, select, [tabindex="0"]'

// While a dialog is open the rest of the page is inert: it cannot be focused, clicked or read out. The notice
// (role="status") stays live, so "Logged." is still announced as a dialog closes.
export function useInertBackground(ref: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    const el = ref.current
    if (!active || !el) return
    const others = [...document.body.children].filter(
      (c): c is HTMLElement => c instanceof HTMLElement && c !== el && !c.contains(el) && c.getAttribute('role') !== 'status',
    )
    const was = others.map((c) => c.inert)
    others.forEach((c) => (c.inert = true))
    return () => others.forEach((c, i) => (c.inert = was[i]))
  }, [ref, active])
}

// Escape closes the topmost open dialog, wherever focus is (a click on a dialog's text moves focus to its panel).
const escapes: (() => void)[] = []
export function useEscape(onEscape: () => void, active = true) {
  const handle = useEffectEvent(onEscape)
  useEffect(() => {
    if (!active) return
    const entry = () => handle()
    escapes.push(entry)
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || escapes[escapes.length - 1] !== entry) return
      e.preventDefault()
      entry()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      escapes.splice(escapes.indexOf(entry), 1)
    }
  }, [active])
}

// Focus goes back to what opened a dialog; if that is gone (a deleted entry) or hidden, to the page's main area.
export function returnFocus(opener: HTMLElement | null) {
  if (opener?.isConnected && !opener.closest('[inert]') && opener.getClientRects().length) opener.focus()
  else document.getElementById('main')?.focus({ preventScroll: true })
}

// A dialog on a glass panel, drawn over the page. It takes focus (the element marked data-autofocus, or the close
// button), keeps Tab inside, closes with Escape, the close button or a click outside, and gives focus back to what
// opened it.
export function Modal({ title, closeLabel, onClose, children }: { title: string; closeLabel: string; onClose: () => void; children: ReactNode }) {
  const id = useId()
  const overlay = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [opener] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)))
  // Declared before the focus effect: on closing, the page stops being inert first, then focus goes back.
  useInertBackground(overlay)
  useEscape(onClose)
  useEffect(() => {
    const p = panel.current
    ;(p?.querySelector<HTMLElement>('[data-autofocus]') ?? p?.querySelector<HTMLElement>('.x'))?.focus()
    return () => returnFocus(opener)
  }, [opener])
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !panel.current) return
    const all = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0)
    const first = all[0]
    const last = all[all.length - 1]
    if (document.activeElement === panel.current) {
      e.preventDefault()
      ;(e.shiftKey ? last : first)?.focus()
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last?.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first?.focus()
    }
  }
  if (typeof document === 'undefined') return null
  return createPortal(
    <div ref={overlay} className="ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} className="panel" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} onKeyDown={onKeyDown}>
        <div className="p-h">
          <h2 id={id}>{title}</h2>
          <button className="x glass" type="button" aria-label={closeLabel} onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
