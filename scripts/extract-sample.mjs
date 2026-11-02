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
