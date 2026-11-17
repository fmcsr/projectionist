import type { Kind, Snap, TitleDetail } from './types'

// Your diary keys titles by kind and id: "movie:jaws", "tv:1396". A film and a series can share an id. TMDB keys
// carry a slug in the page's language ("496243-parazit" in Turkish, "496243-parasite" in English), so only their
// number counts; sample keys are words.
export const refOf = (t: { kind: Kind; key: string }) => `${t.kind}:${/^\d+/.exec(t.key)?.[0] ?? t.key}`

// What the browser keeps of a title: enough to draw its card, its diary line and its spine on the profile shelf.
// Spines take the poster's colors in the sample catalog and the title's light with TMDB.
export function snapOf(d: TitleDetail): Snap {
  const palette = d.poster?.type === 'drawing' ? d.poster.drawing.palette : null
  return {
    kind: d.kind,
    key: d.key,
    title: d.title,
    label: d.label,
    year: d.year,
    poster: d.poster,
    accent: d.theme.sig,
    facts: d.factCount,
    colors: palette ? [palette.bg, palette.fg] : [d.theme.c3, '#eef3f8'],
  }
}
