import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { DESIGN_SYSTEM_VARIANTS } from '@osmova/quasar-design-system/themes'

const origin = 'http://127.0.0.1:6197'
const index = JSON.parse(readFileSync(new URL('../storybook-static/index.json', import.meta.url), 'utf8')) as {
  entries: Record<string, { id: string; type: string }>
}
const stories = Object.values(index.entries).filter((entry) => entry.type === 'story').map((entry) => entry.id)
const variants = Object.values(DESIGN_SYSTEM_VARIANTS)
  .filter(({ name, cssClass }) => cssClass === `ods-variant-${name}`)
  .map(({ name }) => name)

test('the catalog lists every story module', () => {
  expect(variants).toHaveLength(8)
  for (const prefix of ['foundations-', 'components-', 'patterns-', 'conformance-native--', 'conformance-catalog-proof--']) {
    expect(stories.some((id) => id.startsWith(prefix)), prefix).toBe(true)
  }
})

for (const id of stories) {
  test(`${id} renders in every variant, light and dark`, async ({ page }) => {
    test.setTimeout(120_000)
    const failures: string[] = []
    page.on('pageerror', (error) => failures.push(`pageerror: ${error.message}`))
    page.on('console', (message) => { if (message.type() === 'error') failures.push(`console: ${message.text()}`) })
    page.on('requestfailed', (request) => {
      // The next page.goto cancels loads still in flight, such as a late font.
      if (request.failure()?.errorText !== 'net::ERR_ABORTED') failures.push(`request: ${request.url()} ${request.failure()?.errorText}`)
    })
    page.on('response', (response) => { if (response.status() >= 400) failures.push(`HTTP ${response.status()}: ${response.url()}`) })
    for (const variant of variants) {
      for (const mode of ['light', 'dark'] as const) {
        await page.goto(`${origin}/iframe.html?id=${id}&viewMode=story&globals=variant:${variant};mode:${mode}`)
        const body = page.locator('body')
        await expect(body).toHaveAttribute('data-ods-variant', variant)
        await expect(body).toHaveAttribute('data-ods-resolved', mode)
        await expect(page.locator('#storybook-root > *').first()).toBeVisible()
        await expect(page.getByText('Controller blocker')).toHaveCount(0)
        expect(failures, `${variant}/${mode}`).toEqual([])
      }
    }
  })
}
