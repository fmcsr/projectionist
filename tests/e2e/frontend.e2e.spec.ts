import { test, expect } from '@playwright/test'

// Passes with both the sample catalog and TMDB: it checks page structure, not specific films.
test.describe('Frontend', () => {
  test('root redirects to a language', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveURL(/\/(tr|en)$/)
  })

  test('English home renders', async ({ page }) => {
    await page.goto('http://localhost:3000/en')
    await expect(page).toHaveTitle(/Projectionist/)
    await expect(page.locator('.tabs a[aria-current="page"]')).toHaveText('Films')
    await expect(page.locator('.row .card').first()).toBeVisible()
  })

  test('Turkish home renders', async ({ page }) => {
    await page.goto('http://localhost:3000/tr')
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
    await expect(page.locator('.tabs a[aria-current="page"]')).toHaveText('Filmler')
  })

  test('a title page opens from the home page', async ({ page }) => {
    await page.goto('http://localhost:3000/en')
    await page.locator('.row .card').first().click()
    await expect(page).toHaveURL(/\/en\/film\/[^/]+$/)
    await expect(page.locator('h1')).toBeVisible()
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
