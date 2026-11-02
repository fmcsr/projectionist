import type { Locale } from './config'

// Arayüz metinleri. Arayüz neşeli; hap bilgiler makinistin kuru sesiyle yazılır.
const tr = {
  home: 'Projectionist, ana sayfa',
  search: 'Film, kişi ya da bilgi ara',
  menu: 'Menü',
  films: 'Filmler',
  series: 'Diziler',
  diary: 'Günlük',
  profile: 'Profil',
  language: 'Dil',
  soon: 'yakında',
  logFab: 'İzlediğin bir şeyi kaydet',
  logSoon: 'Kaydetme üçüncü aşamada geliyor.',
  heroTitle: 'PROJECTIONIST KURULUYOR.',
  heroText:
    'Bu, ilk sürümün iskeleti: tasarım sistemi, iki dil, içerik yönetimi ve TMDB bağlantısı. Film ve dizi sayfaları sıradaki aşamada geliyor.',
  popular: 'Bu hafta popüler',
  tmdbMissingTitle: 'TMDB anahtarı bekleniyor',
  tmdbMissingText:
    'Filmleri gösterebilmek için .env dosyasına TMDB_READ_TOKEN eklenmeli. Anahtar eklenince bu satır TMDB’nin popüler filmleriyle dolar.',
  tmdbError: 'TMDB’ye şu an ulaşılamadı. Biraz sonra yeniden dene.',
  foot1: 'Projectionist geliştirme sürümü.',
  foot2: 'Bu ürün TMDB API’sini kullanır, ancak TMDB tarafından onaylanmış ya da sertifikalandırılmış değildir.',
}

const en: typeof tr = {
  home: 'Projectionist, home',
  search: 'Search films, people, facts',
  menu: 'Menu',
  films: 'Films',
  series: 'Series',
  diary: 'Diary',
  profile: 'Profile',
  language: 'Language',
  soon: 'soon',
  logFab: 'Log something you watched',
  logSoon: 'Logging arrives in phase three.',
  heroTitle: 'PROJECTIONIST IS BEING BUILT.',
  heroText:
    'This is the skeleton of the first release: the design system, two languages, content management and the TMDB connection. Film and series pages arrive in the next phase.',
  popular: 'Popular this week',
  tmdbMissingTitle: 'Waiting for a TMDB key',
  tmdbMissingText:
    'To show films, add TMDB_READ_TOKEN to the .env file. Once the key is in, this row fills with TMDB’s popular films.',
  tmdbError: 'TMDB could not be reached right now. Try again in a moment.',
  foot1: 'Projectionist development build.',
  foot2: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
}

export type Dictionary = typeof tr
const dictionaries: Record<Locale, Dictionary> = { tr, en }
export const getDictionary = (locale: Locale): Dictionary => dictionaries[locale]
