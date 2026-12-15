import { expect, test } from '@playwright/test'

for (const doc of ['privacy', 'terms'] as const) {
  test(`${doc}: a draft notice, a working table of contents and no "coming soon" badge`, async ({ page }) => {
    await page.goto(`/en/legal/${doc}`)
    await expect(page.getByRole('note').filter({ hasText: 'Draft for legal review' })).toBeVisible()
    await expect(page.getByText('Coming in')).toHaveCount(0)
    const links = page.getByRole('navigation', { name: 'On this page' }).getByRole('link')
    const n = await links.count()
    expect(n).toBeGreaterThanOrEqual(8)
    // Every contents link lands on a section that exists and has a heading.
    for (let i = 0; i < n; i++) {
      const href = await links.nth(i).getAttribute('href')
      const target = page.locator(href as string)
      await expect(target, href as string).toHaveCount(1)
      await expect(target.getByRole('heading', { level: 2 })).toHaveCount(1)
    }
    // Nothing legal is invented: every open point is visibly marked for the client.
    await expect(page.getByText('[PLACEHOLDER', { exact: false }).first()).toBeVisible()
  })
}

test('the privacy text describes the real data flows and names a contact', async ({ page }) => {
  await page.goto('/en/legal/privacy')
  const body = page.locator('main')
  for (const word of [
    'Sample requests',
    'Visit requests',
    'Quote requests',
    'Portal accounts',
    'coffee@addisexporter.com',
  ])
    await expect(body).toContainText(word)
  await expect(body).toContainText('one-way scrambled value')
})

test('the terms keep the producer-priced rule for Tokuma lots and say the site takes no payments', async ({ page }) => {
  await page.goto('/en/legal/terms')
  const body = page.locator('main')
  await expect(body).toContainText('exporter of record')
  await expect(body).toContainText('Set by producer, price on request')
  await expect(body).toContainText('takes no payments')
})

test('Amharic and Afaan Oromoo open the same text with the translation notice', async ({ page }) => {
  for (const l of ['am', 'om']) {
    await page.goto(`/${l}/legal/privacy`)
    await expect(page.getByRole('note').first()).toBeVisible()
    await expect(page.locator('main')).toContainText('coffee@addisexporter.com')
  }
})
