// Extracts the sample catalog from the design prototype (docs/prototype.html) into the files the app uses.
// The site runs on this data when there is no TMDB key. Usage: node scripts/extract-sample.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const html = readFileSync('docs/prototype.html', 'utf8')
const between = (start, end) => {
  const i = html.indexOf(start)
  if (i < 0) throw new Error(`not found: ${start}`)
  const j = html.indexOf(end, i + start.length)
  return html.slice(i, j + end.length)
}

const dataStart = 'const DATA = '
const dataJson = between(dataStart, ';\n').slice(dataStart.length, -2)
const DATA = JSON.parse(dataJson.replace(/<\\\//g, '</'))

const jawsStart = 'const JAWS_DETAILS = '
const jawsLiteral = between(jawsStart, '\n  };').slice(jawsStart.length, -1)
const JAWS_DETAILS = new Function(`return ${jawsLiteral}`)()

// A JavaScript value written in the prototype, from "const NAME = " up to its closing ";".
const literal = (start, end = ';\n') => new Function(`return ${between(start, end).slice(start.length, -end.length)}`)()
const MEMBERS = literal('const MEMBERS = ')
const REVIEWS = literal('const REVIEWS = ')
const REVIEW_EN = literal('const REVIEW_EN = ')
const FEED = literal('const FEED = ')
const DIARY_EN = literal('const DIARY_EN = ')
const BIO = literal('const BIO = ')
const BASE_WATCHED = literal('const BASE_WATCHED = ')
const EARLIER = literal('const EARLIER = ')
const SEED = literal('const SEED = () => (', ');\n')

// Lists from the prototype (sample data).
const POPULAR = {
  movie: ['bladerunner', 'parasite', 'jaws', 'eskiya', 'interstellar', 'shining', 'babam', 'alien', 'getout', 'kisuykusu'],
  tv: ['severance', 'dark', 'chernobyl', 'breakingbad', 'birbaskadir', 'lastofus', 'squidgame', 'ezel', 'stranger', 'office'],
}
// The prototype's data uses Turkish keys: "film" and "dizi" (series).
const kind = (k) => (k === 'dizi' ? 'tv' : 'movie')

const data = {
  titles: DATA.titles.map((x) => ({ ...x, kind: kind(x.kind) })),
  genres: DATA.genres,
  details: { bladerunner: DATA.details.bladerunner, jaws: JAWS_DETAILS },
  books: DATA.books,
  cats: DATA.cats,
  featured: { movie: DATA.featured.film, tv: DATA.featured.dizi },
  top: { movie: DATA.top.film, tv: DATA.top.dizi },
  added: DATA.added,
  popular: POPULAR,
  // Fictional members, their reviews and what friends watched (sample data).
  community: {
    members: MEMBERS,
    reviews: REVIEWS.map((r) => ({ ...r, text: { tr: r.text, en: REVIEW_EN[r.id] ?? r.text } })),
    feed: { movie: FEED.film, tv: FEED.dizi },
  },
  // The sample member whose profile and diary a first visit starts with (the prototype's Deniz).
  me: {
    profile: { member: 'deniz', name: 'Deniz Arslan', handle: 'deniz', city: { tr: 'İstanbul', en: 'Istanbul' }, bio: BIO, watched: BASE_WATCHED, thisYear: 98, lists: 7, following: 6, followers: 128 },
    films: SEED.films,
    diary: SEED.diary.map((d) => (d.text ? { ...d, text: { tr: d.text, en: DIARY_EN[d.id] ?? d.text } } : d)),
    favs: SEED.favs,
    earlier: EARLIER,
  },
}

const defs = between('<svg class="defs"', '</svg>')
const symbols = between('<svg width="0" height="0" style="position:absolute"', '</svg>')

mkdirSync('src/lib/catalog/sample', { recursive: true })
writeFileSync('src/lib/catalog/sample/data.json', JSON.stringify(data))
writeFileSync(
  'src/lib/catalog/sample/sprite.ts',
  `// Poster drawings of the sample catalog (from the prototype). Added to the page only when there is no TMDB key.\nexport const SAMPLE_SPRITE = ${JSON.stringify(defs + symbols)}\n`,
)
console.log(`${data.titles.length} titles, ${Object.keys(data.books).length} fact books, drawings ${Math.round((defs.length + symbols.length) / 1024)} KB`)
