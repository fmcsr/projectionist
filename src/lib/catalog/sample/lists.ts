// Lists for the sample catalog: the sample members' lists and the sample member's own (Deniz), in both languages.
// Unlike the titles, these are not in the prototype; the site's list pages were designed after it.
type L = { tr: string; en: string }
export type SampleList = { id: string; by: string; name: L; desc: L; ranked?: boolean; items: string[]; likes: number }
export type SampleMyList = { id: string; name: L; desc?: L; ranked?: boolean; items: string[]; updated: string }

export const MEMBER_LISTS: SampleList[] = [
  {
    id: 'yagmurlu-geceler',
    by: 'zeynep',
    likes: 1240,
    name: { tr: 'Yağmurlu gece filmleri', en: 'Rainy night films' },
    desc: { tr: 'Dışarıda yağmur, içeride neon. Işıkları kapatıp izleyin.', en: 'Rain outside, neon inside. Watch with the lights off.' },
    items: ['bladerunner', 'se7en', 'taxi', 'matrix', 'lambs', 'fightclub'],
  },
  {
    id: 'turk-sinemasi',
    by: 'mert',
    likes: 2310,
    ranked: true,
    name: { tr: 'Türk sinemasının olmazsa olmazları', en: 'Turkish cinema essentials' },
    desc: { tr: 'Her biri kendi döneminin aynası. Sırası tartışmaya açık, listesi değil.', en: 'Each one mirrors its time. The order is up for debate; the list is not.' },
    items: ['eskiya', 'babam', 'hababam', 'kisuykusu', 'anadolu', 'selvi', 'vizontele', 'gora', 'zugurt', 'tosunpasa'],
  },
  {
    id: 'zihin-bukenler',
    by: 'cem',
    likes: 1870,
    name: { tr: 'Zihin büken bilim kurgu', en: 'Mind-bending science fiction' },
    desc: { tr: 'İzledikten sonra bir süre tavana bakacaksınız.', en: 'You will stare at the ceiling for a while afterwards.' },
    items: ['inception', 'interstellar', 'matrix', 'odyssey', 'bladerunner', 'dark', 'dune', 'dune2'],
  },
  {
    id: 'uykusuz-geceler',
    by: 'ayse',
    likes: 980,
    name: { tr: 'Bir kere izle, bir hafta uyuma', en: 'Watch once, lose a week of sleep' },
    desc: { tr: 'Korkunun klasikleri ve yenileri. Işıkları açık bırakın.', en: 'Horror, old and new. Leave the lights on.' },
    items: ['shining', 'alien', 'thing', 'psycho', 'halloween', 'getout', 'hillhouse', 'midnightmass', 'obsession', 'backrooms'],
  },
  {
    id: 'tek-oturus',
    by: 'ilay',
    likes: 1530,
    name: { tr: 'Bir oturuşta biten diziler', en: 'Series you finish in one sitting' },
    desc: { tr: 'Kısa, yoğun, bırakması imkânsız.', en: 'Short, intense, impossible to put down.' },
    items: ['chernobyl', 'birbaskadir', 'squidgame', 'severance', 'lastofus', 'truedetective', 'midnightmass'],
  },
  {
    id: 'orta-dunya',
    by: 'kaan',
    likes: 2780,
    ranked: true,
    name: { tr: 'Orta Dünya maratonu', en: 'Middle-earth marathon' },
    desc: { tr: 'Hikâyenin sırasıyla altı film. Atıştırmalıkları hazırlayın.', en: 'Six films in story order. Get the snacks ready.' },
    items: ['hobbit1', 'hobbit2', 'hobbit3', 'lotr', 'lotr2', 'lotr3'],
  },
  {
    id: 'mendil',
    by: 'baris',
    likes: 1120,
    name: { tr: 'Mendil hazırlayın', en: 'Have tissues ready' },
    desc: { tr: 'Beni ağlatan filmler. Utanmıyorum.', en: 'Films that made me cry. No shame.' },
    items: ['babam', 'lotr3', 'interstellar', 'spirited', 'shawshank', 'hababam'],
  },
  {
    id: 'akildan-cikmayan-muzikler',
    by: 'elif',
    likes: 860,
    name: { tr: 'Müziği akıldan çıkmayanlar', en: 'Scores you can’t shake' },
    desc: { tr: 'İlk notada tanıdığınız müzikler.', en: 'Scores you recognise from the first note.' },
    items: ['jaws', 'starwars', 'bladerunner', 'interstellar', 'eskiya', 'dune2', 'jp', 'raiders'],
  },
]

export const MY_LISTS: SampleMyList[] = [
  {
    id: 'deniz-gece-seansi',
    ranked: true,
    updated: '2026-11-02',
    name: { tr: 'Gece seansı favorilerim', en: 'My late-show favorites' },
    desc: { tr: 'Gece yarısından sonra en iyi giden filmler.', en: 'Films that play best after midnight.' },
    items: ['jaws', 'bladerunner', 'eskiya', 'parasite', 'spirited'],
  },
  {
    id: 'deniz-kotu-gunler',
    updated: '2026-10-20',
    name: { tr: 'Kötü günler için', en: 'For bad days' },
    desc: { tr: 'Kahkaha garantili.', en: 'Laughter guaranteed.' },
    items: ['hababam', 'vizontele', 'gora', 'office', 'friends'],
  },
  {
    id: 'deniz-bu-kis',
    updated: '2026-10-05',
    name: { tr: 'Bu kış izlenecekler', en: 'To watch this winter' },
    desc: { tr: 'Uzun geceler için birikmiş liste.', en: 'A backlog for long nights.' },
    items: ['alien', 'kisuykusu', 'anadolu', 'thing', 'odyssey', 'dark'],
  },
]
