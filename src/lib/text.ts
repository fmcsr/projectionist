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

// Long titles shrink in large headings; short ones stay full size (the --tl factor in CSS).
export const titleScale = (s: string) => (s.length > 40 ? 0.58 : s.length > 26 ? 0.7 : s.length > 16 ? 0.84 : 1)
