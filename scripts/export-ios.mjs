// Exports the sample catalog to the iOS app (ios/): the content as one JSON file, and every poster drawing as a
// vector PDF in the app's asset catalog. Posters are printed from the site, so the app's match it exactly: the
// drawing, the paper band and the Archivo title. Run it against a running site (dev or production) whenever the
// sample catalog changes:
//
//   node --experimental-strip-types scripts/export-ios.mjs http://localhost:3000
//
// Writes ios/Projectionist/Resources/Catalog.json and ios/Projectionist/Assets.xcassets/Posters/: "poster-<id>" is
// the whole poster, "art-<id>" the drawing alone that title pages use as their backdrop (Jaws has no separate art).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'

import { chromium } from '@playwright/test'

const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const root = new URL('../', import.meta.url)
const app = new URL('ios/Projectionist/', root)

const data = JSON.parse(await readFile(new URL('src/lib/catalog/sample/data.json', root), 'utf8'))
const { MEMBER_LISTS, MY_LISTS } = await import(new URL('src/lib/catalog/sample/lists.ts', root).href)

await mkdir(new URL('Resources/', app), { recursive: true })
await writeFile(new URL('Resources/Catalog.json', app), JSON.stringify({ ...data, memberLists: MEMBER_LISTS, myLists: MY_LISTS }))

const folder = new URL('Assets.xcassets/Posters/', app)
await rm(folder, { recursive: true, force: true })
await mkdir(folder, { recursive: true })
const json = (v) => JSON.stringify(v, null, 2) + '\n'
await writeFile(new URL('Contents.json', folder), json({ info: { author: 'xcode', version: 1 }, properties: { 'provides-namespace': false } }))

async function save(name, pdf) {
  const dir = new URL(`${name}.imageset/`, folder)
  await mkdir(dir)
  await writeFile(new URL(`${name}.pdf`, dir), pdf)
  await writeFile(
    new URL('Contents.json', dir),
    json({
      images: [{ filename: `${name}.pdf`, idiom: 'universal' }],
      info: { author: 'xcode', version: 1 },
      properties: { 'preserves-vector-representation': true, 'template-rendering-intent': 'original' },
    }),
  )
}

// Keeps only the sprite of drawings (both of its SVGs) and one 200 × 300 pt frame on the page, then prints that frame.
const isolate = async (what) => {
  const sprite = document.querySelector('svg.defs')?.parentElement
  const frame = document.createElement('div')
  frame.className = 'ios-frame'
  if (what === 'poster') frame.append(document.querySelector('.fposter .poster').cloneNode(true))
  else frame.innerHTML = `<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice"><use href="#art-${what}" width="200" height="300"/></svg>`
  document.body.replaceChildren(...(sprite ? [sprite] : []), frame)
  const style = document.createElement('style')
  style.textContent = `@page{size:200pt 300pt;margin:0}
    *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    html,body{margin:0!important;padding:0!important;min-height:0!important;background:transparent!important}
    .ios-frame{width:200pt;height:300pt;overflow:hidden}
    .ios-frame>svg{display:block;width:100%;height:100%}
    .ios-frame .poster{width:100%;border-radius:0;box-shadow:none}
    .ios-frame .poster::after{display:none}`
  document.head.append(style)
  await document.fonts.ready
}

// Playwright's own Chromium when it is installed, otherwise the Chrome on this machine.
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }))
const page = await browser.newPage()
for (const t of data.titles) {
  const url = `${base}/en/${t.kind === 'movie' ? 'film' : 'series'}/${t.id}`
  for (const what of t.art ? ['poster', t.id] : ['poster']) {
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.evaluate(isolate, what)
    await save(what === 'poster' ? `poster-${t.id}` : `art-${t.id}`, await page.pdf({ preferCSSPageSize: true, printBackground: true }))
  }
  process.stdout.write('.')
}
await browser.close()
console.log(`\nExported ${data.titles.length} titles to ${new URL('ios/', root).pathname}`)
