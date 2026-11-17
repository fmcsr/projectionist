import type { CSSProperties } from 'react'

// A member's avatar: their initial on their own color.
export function Av({ name, hue, big }: { name: string; hue: number; big?: boolean }) {
  return (
    <span className={big ? 'av big' : 'av'} style={{ '--h': hue } as CSSProperties} aria-hidden="true">
      {name.slice(0, 1)}
    </span>
  )
}
