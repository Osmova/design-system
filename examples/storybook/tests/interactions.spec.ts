import { test, expect } from '@playwright/test'

const origin = 'http://127.0.0.1:6197'

// Template-compiled stories with handlers must render and respond, not only load.
for (const kind of ['playground', 'states']) {
  test(`QAjaxBar ${kind}: renders and Start/Stop run without errors`, async ({ page }) => {
    const failures: string[] = []
    page.on('pageerror', (error) => failures.push(`pageerror: ${error.message}`))
    page.on('console', (message) => { if (message.type() === 'error') failures.push(`console: ${message.text()}`) })
    await page.goto(`${origin}/iframe.html?id=components-feedback-qajaxbar--${kind}&viewMode=story`)
    const start = page.getByRole('button', { name: 'Start', exact: true })
    await expect(start).toBeVisible()
    // The preview also mounts the LoadingBar plugin bar in body; the story's own bar is inside the root.
    const bar = page.locator('#storybook-root .q-loading-bar')
    await expect(bar).toHaveCount(1)
    const before = await bar.evaluate((element) => element.className + element.getAttribute('style'))
    await start.click()
    await expect.poll(() => bar.evaluate((element) => element.className + element.getAttribute('style'))).not.toBe(before)
    await page.getByRole('button', { name: 'Stop', exact: true }).click()
    expect(failures).toEqual([])
  })
}
