import { expect, test } from '@playwright/test'

test.describe('the bar', () => {
  test('one tap opens the small-screen menu and one tap closes it', async ({ page }) => {
    await page.setViewportSize({ width: 576, height: 900 })
    await page.goto('/en/coffee')
    const button = page.getByRole('button', { name: /menu/i })
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    // the bug this guards: closing used to need a second tap
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  test('Escape and a tap outside both close the menu, and focus comes back', async ({ page }) => {
    await page.setViewportSize({ width: 576, height: 900 })
    await page.goto('/en/coffee')
    const button = page.getByRole('button', { name: /menu/i })
    await button.click()
    await page.keyboard.press('Escape')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toBeFocused()
    await button.click()
    await page.locator('h1').click()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  test('the menu reaches the taste matcher and the portal, and closes on the way', async ({ page }) => {
    await page.setViewportSize({ width: 576, height: 900 })
    await page.goto('/en/coffee')
    const button = page.getByRole('button', { name: /menu/i })
    await button.click()
    const id = await button.getAttribute('aria-controls')
    const panel = page.locator(`[id="${id}"]`)
    await expect(panel.getByRole('link', { name: 'Find your coffee' })).toBeVisible()
    await expect(panel.getByRole('link', { name: 'Portal' })).toBeVisible()
    await panel.getByRole('link', { name: 'Find your coffee' }).click()
    await expect(page).toHaveURL(/\/tools\/taste$/)
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  test('a wide screen shows the full bar with no sideways scroll', async ({ page }) => {
    for (const width of [1280, 1536, 1920]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/en/coffee')
      const nav = page.getByRole('navigation', { name: 'Main' })
      await expect(nav.getByRole('link', { name: 'Find your coffee' })).toBeVisible()
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(over, `overflow at ${width}`).toBeLessThanOrEqual(0)
    }
  })
})
