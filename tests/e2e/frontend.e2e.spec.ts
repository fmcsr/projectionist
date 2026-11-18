import { type Page, test, expect } from '@playwright/test'

// Passes with both the sample catalog and TMDB: it checks page structure, not specific films.
// The default viewport is wide, so navigation is in the rail.
// Tests that act right away open the page and wait until it is idle, so the page's scripts are running before a
// click (a click before that is lost).
const open = async (page: Page, path: string) => {
  await page.goto(`http://localhost:3000${path}`)
  await page.waitForLoadState('networkidle')
}
test.describe('Frontend', () => {
  test('root redirects to a language', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveURL(/\/(tr|en)$/)
  })

  test('English home renders', async ({ page }) => {
    await page.goto('http://localhost:3000/en')
    await expect(page).toHaveTitle(/Projectionist/)
    await expect(page.locator('.rail a[aria-current="page"]')).toHaveText('Home')
    await expect(page.locator('.hero .slide.on h2')).toBeVisible()
    await expect(page.locator('.home .row .card').first()).toBeVisible()
  })

  test('Turkish home renders', async ({ page }) => {
    await page.goto('http://localhost:3000/tr')
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
    await expect(page.locator('.rail a[aria-current="page"]')).toHaveText('Ana sayfa')
  })

  test('the rail opens the films and series pages', async ({ page }) => {
    await page.goto('http://localhost:3000/en')
    await page.locator('.rail a', { hasText: 'Films' }).click()
    await expect(page).toHaveURL(/\/en\/films$/)
    await expect(page.locator('.rail a[aria-current="page"]')).toHaveText('Films')
    await page.locator('.rail a', { hasText: 'Series' }).click()
    await expect(page).toHaveURL(/\/en\/series$/)
  })

  test('a title page opens from the home page', async ({ page }) => {
    await page.goto('http://localhost:3000/en')
    await page.locator('.home .row .card').first().click()
    await expect(page).toHaveURL(/\/en\/(film|series)\/[^/]+$/)
    await expect(page.locator('h1')).toBeVisible()
  })

  test('the search dialog suggests titles', async ({ page }) => {
    await open(page, '/en')
    await page.locator('.rail button', { hasText: 'Search' }).click()
    await expect(page.locator('[role="dialog"] input')).toBeFocused()
    await page.keyboard.type('blade')
    await expect(page.locator('[role="option"]').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('[role="dialog"]')).toHaveCount(0)
  })

  test('search finds titles', async ({ page }) => {
    await page.goto('http://localhost:3000/en/search?q=blade')
    await expect(page.locator('.grid .card').first()).toBeVisible()
  })

  test('your rating, like and watched mark stay in this browser and can be taken back', async ({ page }) => {
    await page.goto('http://localhost:3000/en/films')
    await page.locator('.home .row .card').first().click()
    await page.waitForLoadState('networkidle')
    const rate = page.locator('.fmain .rate')
    const [seen, like] = [page.locator('.toggles button').nth(0), page.locator('.toggles button').nth(1)]
    await rate.focus()
    await page.keyboard.press('End')
    await expect(rate).toHaveAttribute('aria-valuenow', '5')
    await expect(seen).toHaveAttribute('aria-pressed', 'true')
    if ((await like.getAttribute('aria-pressed')) !== 'true') await like.click()
    await page.reload()
    await expect(rate).toHaveAttribute('aria-valuenow', '5')
    await expect(like).toHaveAttribute('aria-pressed', 'true')
    // The rating comes off on its own; unwatching takes the like with it.
    await page.locator('.rate-x').click()
    await expect(rate).toHaveAttribute('aria-valuenow', '0')
    await seen.click()
    await expect(seen).toHaveAttribute('aria-pressed', 'false')
    await expect(like).toHaveAttribute('aria-pressed', 'false')
  })

  test('a review is written, edited and deleted from the title page', async ({ page }) => {
    await page.goto('http://localhost:3000/en/films')
    await page.locator('.home .row .card').nth(1).click()
    await page.waitForLoadState('networkidle')
    await page.locator('.rev-new').click()
    const dialog = page.locator('[role="dialog"]')
    await expect(dialog.locator('textarea')).toBeFocused()
    await page.keyboard.type('Written by the end-to-end test.')
    await dialog.locator('button[type="submit"]').click()
    const mine = page.locator('.rev.is-mine')
    await expect(mine).toHaveCount(1)
    await expect(mine).toContainText('Written by the end-to-end test.')

    await mine.locator('.rev-edit').click()
    await expect(dialog.locator('h2')).toHaveText('Edit entry')
    await dialog.locator('textarea').fill('Edited by the end-to-end test.')
    await dialog.locator('button[type="submit"]').click()
    await expect(mine).toContainText('Edited by the end-to-end test.')

    await mine.locator('.rev-edit').click()
    await dialog.locator('.lgf-foot button', { hasText: 'Delete' }).click()
    await dialog.locator('.btn.danger').click()
    await expect(mine).toHaveCount(0)
  })

  test('favorites are picked on the profile and liked titles appear there', async ({ page }) => {
    await page.goto('http://localhost:3000/en/films')
    await page.locator('.home .row .card').nth(2).click()
    await page.waitForLoadState('networkidle')
    const title = await page.locator('.fmain h1').innerText()
    const like = page.locator('.toggles button').nth(1)
    if ((await like.getAttribute('aria-pressed')) !== 'true') await like.click()
    await page.locator('.rail a', { hasText: 'Profile' }).click()
    const liked = page.locator('section', { has: page.locator('h2', { hasText: 'Films you liked' }) })
    await expect(liked.locator('.card').first()).toHaveAttribute('aria-label', new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'))

    await page.locator('.sh-btn', { hasText: 'Edit' }).click()
    if (await page.locator('.fav-x').count()) await page.locator('.fav-x').first().click()
    await page.locator('.fav-add').first().click()
    const dialog = page.locator('[role="dialog"]')
    await expect(dialog.locator('input[type="search"]')).toBeFocused()
    await page.keyboard.type('dune')
    await expect(dialog.locator('.res button').first()).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(dialog).toHaveCount(0)
    await expect(page.locator('.favs .fav .card', { hasText: /dune/i }).first()).toBeVisible()
  })

  test('logging a title adds it to the diary and the profile shelf', async ({ page }) => {
    await open(page, '/en')
    await page.locator('.fab').click()
    const dialog = page.locator('[role="dialog"]')
    await expect(dialog.locator('input[type="search"]')).toBeFocused()
    await page.keyboard.type('blade')
    await dialog.locator('.res button').first().click()
    await expect(dialog.locator('.rate')).toBeFocused()
    await page.keyboard.press('End')
    await dialog.locator('textarea').fill('Logged by the end-to-end test.')
    await dialog.locator('button[type="submit"]').click()
    await expect(dialog).toHaveCount(0)
    await expect(page.locator('.toast')).toContainText('Logged.')

    await page.locator('.rail a', { hasText: 'Diary' }).click()
    await expect(page).toHaveURL(/\/en\/diary$/)
    const latest = page.locator('.log .lg').first()
    await expect(latest).toContainText('Logged by the end-to-end test.')
    const href = await latest.locator('a.f').getAttribute('href')
    await page.locator('.views button', { hasText: 'Table' }).click()
    await expect(page.locator('.tbl .tbl-r a.t').first()).toHaveAttribute('href', href ?? '')
    await page.locator('.views button', { hasText: 'Calendar' }).click()
    await expect(page.locator(`.cal a.day[href="${href}"]`).first()).toBeVisible()

    await page.locator('.rail a', { hasText: 'Profile' }).click()
    await expect(page.locator(`.shelf a.spine[href="${href}"]`)).toHaveCount(1)

    // The review shows first on the title's page.
    await page.goto(`http://localhost:3000${href}`)
    await expect(page.locator('.rev').first()).toContainText('Logged by the end-to-end test.')
  })

  test('facts follow the cut you pick', async ({ page }) => {
    test.skip(!!process.env.TMDB_READ_TOKEN, 'facts come from the sample catalog for now')
    await open(page, '/en/film/bladerunner')
    const cuts = page.locator('.ftop .vers button')
    await expect(cuts).toHaveCount(3)
    await cuts.first().click()
    await expect(cuts.first()).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.fact .note', { hasText: 'Different in this cut' }).first()).toBeVisible()
    const knew = page.locator('.fact').first().locator('.fact-a button', { hasText: 'I knew it' })
    await knew.click()
    await expect(knew).toHaveAttribute('aria-pressed', 'true')
    await page.locator('.fact').first().locator('.fact-a button', { hasText: 'Share' }).click()
    await expect(page.locator('[role="dialog"] .card9')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('[role="dialog"]')).toHaveCount(0)
  })

  test('watch-along shows each fact as its moment comes and keeps time across a reload', async ({ page }) => {
    test.skip(!!process.env.TMDB_READ_TOKEN, 'facts come from the sample catalog for now')
    await page.clock.install({ time: new Date('2026-11-18T20:00:00') })
    await open(page, '/en/film/jaws')
    await page.locator('#facts').getByRole('link', { name: 'Watch-along' }).click()
    await expect(page).toHaveURL(/\/en\/film\/jaws\/watch$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Jaws' })).toBeVisible()
    await expect(page.locator('.rail')).toBeHidden()
    await expect(page.locator('.w-tc')).toHaveText('00:00:00')
    await expect(page.locator('.w-now')).toHaveCount(0)
    await page.waitForLoadState('networkidle')

    // A fact at the very start arrives with Start; the next ones as their moment comes.
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.locator('.w-now h2')).toHaveText('Two notes')
    await page.clock.fastForward('04:00')
    await expect(page.locator('.w-tc')).toHaveText(/^00:04:0\d$/)
    await expect(page.locator('.w-now h2')).toHaveText('Wires pulled from the shore')
    await expect(page.locator('.w-earlier summary')).toHaveText('Earlier facts (1)')
    await expect(page.locator('.w-next')).toHaveText('Next fact: 00:16:00')

    // The clock is kept as the moment it started, so it runs on after a reload.
    await page.reload()
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await expect(page.locator('.w-now h2')).toHaveText('Wires pulled from the shore')

    // Paused, it holds; the buttons move it.
    await page.getByRole('button', { name: 'Pause' }).click()
    const held = await page.locator('.w-tc').textContent()
    const secs = (s: string | null) => (s ?? '').split(':').reduce((a, b) => a * 60 + Number(b), 0)
    await page.clock.fastForward('01:00')
    await expect(page.locator('.w-tc')).toHaveText(held ?? '')
    await page.getByRole('button', { name: 'Forward 1 minute' }).click()
    await page.getByRole('button', { name: 'Back 10 seconds' }).click()
    expect(secs(await page.locator('.w-tc').textContent())).toBe(secs(held) + 50)

    // At the end it stops and offers the diary.
    await page.getByRole('button', { name: 'Resume' }).click()
    await page.clock.fastForward('02:10:00')
    await expect(page.getByRole('button', { name: 'Start over' })).toBeVisible()
    await expect(page.locator('.w-tc')).toHaveText('02:04:00')
    await page.locator('.w-end').getByRole('button', { name: 'Log' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('link', { name: 'Leave watch-along' }).click()
    await expect(page).toHaveURL(/\/en\/film\/jaws$/)
  })

  test('a list is created, filled from a title page, renamed and deleted', async ({ page }) => {
    await open(page, '/en/lists')
    await page.locator('.lc-new').click()
    const dialog = page.locator('[role="dialog"]')
    await dialog.locator('input.inp').fill('E2E list')
    await dialog.locator('button[type="submit"]').click()
    await expect(page).toHaveURL(/\/en\/lists\/l[0-9a-z]+$/)
    const listUrl = page.url()

    await open(page, '/en/films')
    await page.locator('.home .row .card').first().click()
    await page.waitForLoadState('networkidle')
    await page.locator('.toggles button', { hasText: /Add to list|In \d+ lists?/ }).click()
    const row = dialog.locator('.ltl-i', { hasText: 'E2E list' })
    await row.click()
    await expect(row).toHaveAttribute('aria-checked', 'true')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)

    await page.goto(listUrl)
    await page.waitForLoadState('networkidle')
    await expect(page.locator('.lgrid-t .card')).toHaveCount(1)
    await page.locator('.lh-a .btn').click()
    await page.locator('.le input.inp').fill('E2E list renamed')
    await expect(page.locator('.lh h1')).toHaveText('E2E list renamed')
    await page.locator('.lgf-foot button', { hasText: 'Delete list' }).click()
    await page.locator('.btn.danger').click()
    await expect(page).toHaveURL(/\/en\/lists$/)
    await expect(page.locator('.lc', { hasText: 'E2E list renamed' })).toHaveCount(0)
  })

  test('a member list shows its titles in order and can be liked', async ({ page }) => {
    test.skip(!!process.env.TMDB_READ_TOKEN, 'members’ lists come from the sample catalog for now')
    await open(page, '/en/lists/orta-dunya')
    await expect(page.locator('.li-n')).toHaveCount(6)
    await expect(page.locator('.li').first().locator('.card')).toHaveAttribute('aria-label', /^The Hobbit: An Unexpected Journey/)
    const like = page.locator('.lh-a .btn')
    await like.click()
    await expect(like).toHaveAttribute('aria-pressed', 'true')
  })

  test('unknown pages show the localized 404', async ({ page }) => {
    const res = await page.goto('http://localhost:3000/tr/yok-boyle-bir-sayfa')
    expect(res?.status()).toBe(404)
    await expect(page.locator('h1')).toHaveText('Bu sayfa bulunamadı.')
  })
})
