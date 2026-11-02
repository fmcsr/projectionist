// Metin yardımcıları. Büyük harf metnin diline göre yapılır: Türkçede i → İ, İngilizcede i → I.
export const upperTr = (s: string) => s.toLocaleUpperCase('tr-TR')
export const upperEn = (s: string) => s.toLocaleUpperCase('en-US')

const TR_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }

// Türkçe karakter yazmadan arayanlar için: "eskiya" → "Eşkıya"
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
