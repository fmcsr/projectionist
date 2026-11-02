import type { Theme } from '@/lib/catalog/types'

// Film sayfasının ışığı ve sinyal rengi. Sayfa değişince bu stil değişir; renkler bir buçuk saniyede akar (G3).
export function ThemeStyle({ theme }: { theme: Theme }) {
  const css = `body{--c1:${theme.c1};--c2:${theme.c2};--c3:${theme.c3};--mark:${theme.mark};--sig:${theme.sig};--onsig:${theme.onsig};--surf:${theme.surf};--surf2:${theme.surf2}}`
  return <style>{css}</style>
}
