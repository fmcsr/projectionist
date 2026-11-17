// Text helpers. Uppercasing follows the language of the text: i → İ in Turkish, i → I in English.
export const upperTr = (s: string) => s.toLocaleUpperCase('tr-TR')
export const upperEn = (s: string) => s.toLocaleUpperCase('en-US')

const TR_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }

// For searches typed without Turkish characters: "eskiya" → "Eşkıya"
export const fold = (s: string) =>
  s
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşü]/g, (c) => TR_MAP[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

export const slugify = (s: string) =>
  fold(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

// Search: every word of the query starts a word of the name, ignoring case and Turkish letters, so "dun" finds Dune
// but not "Beş Ordunun Savaşı". The name without punctuation counts as a word too: "gora" finds "G.O.R.A.".
const words = (s: string) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
export function matches(name: string, query: string) {
  const w = words(name)
  const q = words(query)
  w.push(w.join(''))
  return q.length > 0 && q.every((x) => w.some((y) => y.startsWith(x)))
}

// Long titles shrink in large headings; short ones stay full size (the --tl factor in CSS).
export const titleScale = (s: string) => (s.length > 40 ? 0.58 : s.length > 26 ? 0.7 : s.length > 16 ? 0.84 : 1)

// A rating as stars, "★★★★½"; empty when there is none.
export const starsText = (v: number | null | undefined) => (v ? '★'.repeat(Math.floor(v)) + (v % 1 ? '½' : '') : '')
