import type { Theme } from '@/lib/catalog/types'

// Light and signal color of a film page. The style changes with the page, and the colors flow over 1.6 seconds (G3).
export function ThemeStyle({ theme }: { theme: Theme }) {
  const css = `body{--c1:${theme.c1};--c2:${theme.c2};--c3:${theme.c3};--mark:${theme.mark};--sig:${theme.sig};--onsig:${theme.onsig};--surf:${theme.surf};--surf2:${theme.surf2}}`
  return <style>{css}</style>
}
