import { test, expect } from '@playwright/test'

test.describe('Frontend', () => {
  test('root redirects to a language', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveURL(/\/(tr|en)$/)
  })

  test('English home renders', async ({ page }) => {
    await page.goto('http://localhost:3000/en')
    await expect(page).toHaveTitle(/Projectionist/)
    await expect(page.locator('h1').first()).toHaveText('PROJECTIONIST IS BEING BUILT.')
  })

  test('Turkish home renders', async ({ page }) => {
    await page.goto('http://localhost:3000/tr')
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
    await expect(page.locator('h1').first()).toHaveText('PROJECTIONIST KURULUYOR.')
  })
})
