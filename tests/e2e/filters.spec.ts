import { expect, test } from '@playwright/test'

test.describe('offer list filters', () => {
  test('a tick box applies itself, and the Apply button is gone', async ({ page }) => {
    await page.goto('/en/coffee')
    // the button is there for a browser with no JavaScript, and hidden once the filters are live
    await expect(page.getByRole('button', { name: /apply|show lots/i })).toBeHidden()
    await page.getByRole('checkbox', { name: 'Washed' }).check()
    await expect(page).toHaveURL(/[?&]process=Washed/)
    await expect(page.getByRole('checkbox', { name: 'Washed' })).toBeChecked()
  })

  test('typing a score waits for the typing to stop, then applies', async ({ page }) => {
    await page.goto('/en/coffee')
    await page.getByRole('spinbutton').fill('87')
    await expect(page).toHaveURL(/[?&]minScore=87/, { timeout: 5000 })
  })

  test('the sort order applies at once and the page does not jump', async ({ page }) => {
    await page.goto('/en/coffee')
    await page.evaluate(() => window.scrollTo(0, 400))
    const before = await page.evaluate(() => window.scrollY)
    await page.getByRole('combobox').selectOption('name')
    await expect(page).toHaveURL(/[?&]sort=name/)
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(120)
  })

  test('with no JavaScript the form still works through its button', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/en/coffee')
    const apply = page.getByRole('button', { name: /apply|show lots/i })
    await expect(apply).toBeVisible()
    await page.getByRole('checkbox', { name: 'Washed' }).check()
    await apply.click()
    await expect(page).toHaveURL(/[?&]process=Washed/)
    await context.close()
  })
})
