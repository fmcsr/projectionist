'use client'

import { type CSSProperties, useState } from 'react'

const clamp = (v: number) => Math.min(1, Math.max(0, v))

// Half-star rating, as on Letterboxd: click or drag along the stars, or use the arrow keys (Home ½, End 5, Delete
// removes it). With a mouse the stars under the pointer light up before you click.
export function Rate({
  value,
  label,
  text,
  onChange,
  autoFocus,
}: {
  value: number
  label: string
  text: (v: number) => string
  onChange: (v: number) => void
  autoFocus?: boolean
}) {
  const [held, setHeld] = useState<number | null>(null)
  const [drag, setDrag] = useState(false)
  const shown = held ?? value
  const at = (el: HTMLElement, x: number) => {
    const b = el.getBoundingClientRect()
    return Math.max(0.5, Math.ceil(clamp((x - b.left) / b.width) * 10) / 2)
  }
  return (
    <span
      className="rate"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={5}
      aria-valuenow={value}
      aria-valuetext={text(value)}
      data-autofocus={autoFocus || undefined}
      style={{ '--v': shown } as CSSProperties}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        e.currentTarget.focus()
        e.currentTarget.setPointerCapture(e.pointerId)
        setDrag(true)
        setHeld(at(e.currentTarget, e.clientX))
      }}
      onPointerMove={(e) => {
        if (drag || e.pointerType === 'mouse') setHeld(at(e.currentTarget, e.clientX))
      }}
      onPointerUp={(e) => {
        if (!drag) return
        setDrag(false)
        onChange(at(e.currentTarget, e.clientX))
        if (e.pointerType !== 'mouse') setHeld(null)
      }}
      onPointerLeave={() => {
        if (!drag) setHeld(null)
      }}
      onPointerCancel={() => {
        setDrag(false)
        setHeld(null)
      }}
      onKeyDown={(e) => {
        const step = ({ ArrowLeft: -0.5, ArrowDown: -0.5, ArrowRight: 0.5, ArrowUp: 0.5 } as Record<string, number>)[e.key]
        const clear = e.key === 'Delete' || e.key === 'Backspace'
        if (!step && !clear && e.key !== 'Home' && e.key !== 'End') return
        e.preventDefault()
        // The keys work from the rating, so the stars stop showing where the pointer rests.
        setHeld(null)
        const next = e.key === 'Home' ? 0.5 : e.key === 'End' ? 5 : clear || (step < 0 && !value) ? 0 : Math.min(5, Math.max(0.5, value + step))
        if (next !== value) onChange(next)
      }}
    />
  )
}
