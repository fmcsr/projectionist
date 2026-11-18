// Takes the English screenshots shown in the README into docs/screenshots.
// Uses the Chrome installed on this machine in headless mode; it does not download a browser.
// Start a production build first, so the dev server's badges stay out of the shots:
//   npm run build && npx next start -p 3100
//   npm run screenshots            (or: node scripts/screenshots.mjs http://localhost:3100)
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:3100'
const out = fileURLToPath(new URL('../docs/screenshots/', import.meta.url))
const desktop = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }

// The diary and profile start from the sample member's, so they show a full shelf and log book. "scroll" brings a
// part of the page to the top; "click" opens something first (the log dialog).
const shots = [
  { name: 'home', path: '/en', ...desktop },
  { name: 'film', path: '/en/film/bladerunner', ...desktop },
  { name: 'reviews', path: '/en/film/bladerunner', scroll: 'section:has(.revs)', ...desktop },
  { name: 'facts', path: '/en/film/bladerunner#facts', ...desktop },
  { name: 'log', path: '/en/film/bladerunner', click: '.fmain .acts .btn', ...desktop },
  { name: 'diary', path: '/en/diary', ...desktop },
  { name: 'profile', path: '/en/profile', ...desktop },
  { name: 'lists', path: '/en/lists', ...desktop },
  { name: 'list', path: '/en/lists/orta-dunya', ...desktop },
  { name: 'director', path: '/en/person/peter-jackson', ...desktop },
  { name: 'phone-home', path: '/en', ...phone },
  { name: 'phone-film', path: '/en/film/lotr3', ...phone },
  { name: 'phone-diary', path: '/en/diary', ...phone },
  { name: 'phone-profile', path: '/en/profile', ...phone },
]

await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const { name, path, scroll, click, ...device } of shots) {
    // Reduced motion: the showcase does not rotate and the light does not breathe, so every shot comes out the same.
    const context = await browser.newContext({ ...device, reducedMotion: 'reduce', colorScheme: 'dark', locale: 'en-GB' })
    const page = await context.newPage()
    await page.goto(base + path, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    if (scroll) await page.locator(scroll).first().evaluate((el) => el.scrollIntoView({ block: 'start' }))
    if (click) {
      await page.locator(click).first().click()
      await page.locator('[role="dialog"]').waitFor()
    }
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${out}${name}.png` })
    await context.close()
    console.log(`docs/screenshots/${name}.png`)
  }
} finally {
  await browser.close()
}
