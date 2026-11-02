import type { Theme } from './types'

// Color helpers and theme: the light (c1–c3), the logo mark's light, the signal color and lightly tinted surfaces.
const BASE = '#080b10'
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const hex = (a: number[]) => '#' + a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')

export const mix = (a: string, b: string, k: number) => {
  const A = rgb(a)
  const B = rgb(b)
  return hex(A.map((v, i) => v + (B[i] - v) * k))
}

export const lum = (h: string) =>
  rgb(h)
    .map((c) => {
      const s = c / 255
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    .reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i], 0)

export const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

export const hsl = (h: string): [number, number, number] => {
  const [r, g, b] = rgb(h).map((v) => v / 255)
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  const d = mx - mn
  const l = (mx + mn) / 2
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(hh * 60 + 360) % 360, s, l]
}

export const toHex = hex

// Accents too dark to read on the dark base are lightened.
export const readableAccent = (accent: string) => (lum(accent) < 0.09 ? mix(accent, '#ffffff', 0.35) : accent)

export const NEUTRAL: Theme = {
  c1: '#2b3a8a',
  c2: '#1a2658',
  c3: '#191438',
  mark: '#9aa8ff',
  sig: '#f2f2f4',
  onsig: '#111114',
  surf: '#111824',
  surf2: '#172131',
}

// Theme from two of the film's colors: the accent and the second color furthest from it in hue.
export function themeFrom(accent: string, others: string[]): Theme {
  const sig = readableAccent(accent)
  const [ha] = hsl(accent)
  const alt =
    others
      .map((c) => {
        const [h, s] = hsl(c)
        const d = Math.min(Math.abs(h - ha), 360 - Math.abs(h - ha))
        return { c, k: d * (s > 0.18 ? 1 : 0.2) }
      })
      .sort((a, b) => b.k - a.k)[0]?.c ?? accent
  return {
    c1: mix(accent, BASE, 0.5),
    c2: mix(alt, BASE, 0.62),
    c3: mix(accent, BASE, 0.84),
    mark: sig,
    sig,
    onsig: contrast('#ffffff', sig) >= 3.2 ? '#ffffff' : '#0b0f16',
    surf: mix('#111824', accent, 0.09),
    surf2: mix('#172131', accent, 0.12),
  }
}
