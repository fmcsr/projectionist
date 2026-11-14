import { test, expect } from '@playwright/test'

// Passes with both the sample catalog and TMDB: it checks page structure, not specific films.
// The default viewport is wide, so navigation is in the rail.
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
    await page.goto('http://localhost:3000/en')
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

  test('unknown pages show the localized 404', async ({ page }) => {
    const res = await page.goto('http://localhost:3000/tr/yok-boyle-bir-sayfa')
    expect(res?.status()).toBe(404)
    await expect(page.locator('h1')).toHaveText('Bu sayfa bulunamadı.')
  })
})
