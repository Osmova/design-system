import { expect, test, type Page } from '@playwright/test'
import { gotoGalleryPage } from './helpers'

const DOC_PAGES = [
  ['overview', 'Overview', 'ods-site-overview'],
  ['runtime', 'Runtime', 'ods-site-runtime'],
  ['quasar', 'Quasar', 'ods-site-adapter-quasar'],
  ['tailwind', 'Tailwind v4 Planned', 'ods-site-adapter-tailwind'],
  ['daisyui', 'daisyUI Planned', 'ods-site-adapter-daisyui'],
  ['nuxt-ui', 'Nuxt UI Planned', 'ods-site-adapter-nuxt-ui'],
] as const

test('the site opens on the Osmova Design System overview with core and adapter groups', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('.gallery-title__mark')).toHaveText('Osmova')
  await expect(page.locator('.gallery-title__sub')).toHaveText('Design System')
  await expect(page.locator('[data-test="ods-site-overview"]')).toBeVisible()
  await expect(page.locator('.gallery-nav__header')).toHaveText(['Core', 'Foundations', 'Adapters', 'Quasar components'])
  expect(new URL(page.url()).hash).toBe('')
})

for (const [tab, label, hook] of DOC_PAGES) {
  test(`${tab} page is reachable from the navigation`, async ({ page }) => {
    await page.goto('./#tokens')
    await gotoGalleryPage(page, label)
    await expect(page.locator(`[data-test="${hook}"]`)).toBeVisible()
    // The landing page keeps a bare address.
    expect(new URL(page.url()).hash).toBe(tab === 'overview' ? '' : `#${tab}`)
  })
}

test('planned adapters make no support claim', async ({ page }) => {
  for (const tab of ['tailwind', 'daisyui', 'nuxt-ui']) {
    await page.goto(`./#${tab}`)
    const panel = page.locator(`[data-test="ods-site-adapter-${tab}"]`)
    await expect(panel.locator('.q-badge')).toHaveText('Planned')
    await expect(panel).not.toContainText(/%|\bsupported\b|\bcovered\b/i)
  }
})

test('in-page links keep the theme parameters, replace history and focus the destination heading', async ({ page }) => {
  await page.goto('./#overview?mode=light&variant=ink&ink=navy')
  // The closed mobile drawer hides the landmark from the accessibility tree, so check the element.
  await expect(page.locator('nav[aria-label="Site"] .gallery-nav')).toHaveCount(1)
  const length = await page.evaluate(() => history.length)
  await page.locator('[data-test="ods-site-overview"]').getByRole('link', { name: 'Open runtime' }).click()
  await expect(page.locator('#page-runtime')).toBeFocused()
  expect(new URL(page.url()).hash).toBe('#runtime?mode=light&ink=navy&variant=ink')
  expect(await page.evaluate(() => history.length)).toBe(length)
  await expect(page.locator('body')).toHaveAttribute('data-ods-ink', 'navy')
})

test('modified clicks open a new tab and leave the current page alone', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'modifier clicks are a desktop interaction')
  await page.goto('./#overview')
  const before = page.url()
  const popup = context.waitForEvent('page')
  await page.locator('[data-test="ods-site-overview"]').getByRole('link', { name: 'Open runtime' }).click({ modifiers: ['ControlOrMeta'] })
  const opened = await popup
  await opened.waitForURL(/#runtime$/)
  expect(opened.url()).toBe(new URL('./#runtime', before).href)
  await expect(opened.locator('[data-test="ods-site-runtime"]')).toBeVisible()
  await expect(opened.locator('#page-runtime')).toHaveText('Runtime')
  expect(page.url()).toBe(before)
})

test('links to demo pages focus that page heading', async ({ page }) => {
  await page.goto('./#runtime')
  await page.locator('[data-test="ods-site-runtime"]').getByRole('link', { name: 'Variants' }).click()
  await expect.poll(() => panelSlides(page)).toBe(0)
  await expect(page.locator('#page-variants')).toBeFocused()
  // The heading is visually hidden, so its box is checked against the viewport below the fixed header.
  const box = (await page.locator('#page-variants').boundingBox())!
  const header = (await page.locator('.gallery-header').boundingBox())!
  const viewport = page.viewportSize()!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.y).toBeGreaterThanOrEqual(header.y + header.height)
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
  await expect(page.getByRole('main', { name: 'Variants' })).toHaveCount(1)
})

test('each page panel is named by its tab and controlled by it', async ({ page, isMobile }) => {
  await page.goto('./#runtime')
  if (isMobile) await page.getByRole('button', { name: 'Pages', exact: true }).click()
  const tab = page.getByRole('tab', { name: 'Runtime', exact: true })
  const panel = page.getByRole('tabpanel', { name: 'Runtime', exact: true })
  await expect(panel).toHaveCount(1)
  await expect(panel).toHaveAttribute('aria-labelledby', (await tab.getAttribute('id'))!)
  await expect(tab).toHaveAttribute('aria-controls', (await panel.getAttribute('id'))!)
})

for (const [start, key] of [['overview', 'Enter'], ['runtime', ' ']] as const) {
  test(`${key === 'Enter' ? 'Enter' : 'Space'} on a drawer tab ${start === 'runtime' ? 'already selected ' : ''}closes the drawer and focuses the page heading`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'the drawer overlays only on narrow screens')
    await page.goto(`./#${start}`)
    await page.getByRole('button', { name: 'Pages', exact: true }).click()
    await expect(page.locator('.gallery-nav')).toBeInViewport()
    await page.getByRole('tab', { name: 'Runtime', exact: true }).focus()
    await page.keyboard.press(key)
    await expect(page.locator('.gallery-nav')).not.toBeInViewport()
    await expect(page.locator('[data-test="ods-site-runtime"]')).toBeVisible()
    await expect(page.locator('#page-runtime')).toBeFocused()
    await expect(page.locator('#page-runtime')).toBeInViewport({ ratio: 1 })
  })
}

function panelSlides(page: Page) {
  return page.evaluate(() => document.getAnimations().filter(animation => (animation.effect as KeyframeEffect | null)?.target?.matches('.gallery-panels .q-panel')).length)
}
