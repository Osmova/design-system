import { readFileSync } from 'node:fs'
import { devices, expect, test, type Page } from '@playwright/test'
import { gotoGalleryPage } from './helpers'

const DOC_PAGES = [
  ['overview', 'Overview', 'ods-site-overview'],
  ['runtime', 'Runtime', 'ods-site-runtime'],
  ['quasar', 'Quasar', 'ods-site-adapter-quasar'],
  ['tailwind', 'Tailwind v4', 'ods-site-adapter-tailwind'],
  ['daisyui', 'daisyUI', 'ods-site-adapter-daisyui'],
  ['nuxt-ui', 'Nuxt UI', 'ods-site-adapter-nuxt-ui'],
  ['shadcn-ui', 'shadcn/ui', 'ods-site-adapter-shadcn-ui'],
  ['unocss', 'UnoCSS', 'ods-site-adapter-unocss'],
  ['headless', 'Headless libraries', 'ods-site-adapter-headless'],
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

const IMPORT_ORDER = {
  tailwind: `@import "@osmova/design-system/css";
@import "tailwindcss";
@import "@osmova/design-system/tailwind/theme.css";
@import "@osmova/design-system/tailwind/dark.css";`,
  daisyui: `@import "@osmova/design-system/css";
@import "tailwindcss";
@plugin "daisyui" {
  themes: false;
}
@import "@osmova/design-system/tailwind/theme.css";
@import "@osmova/design-system/tailwind/dark.css";
@import "@osmova/design-system/daisyui/theme.css";`,
  'nuxt-ui': `@import "tailwindcss";
@import "@nuxt/ui";
@import "@osmova/design-system/css";
@import "@osmova/design-system/tailwind/theme.css";
@import "@osmova/design-system/nuxt-ui/theme.css";`,
  'shadcn-ui': `@import "@osmova/design-system/css";
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css"; /* if init wrote it */
@import "@osmova/design-system/shadcn/theme.css";`,
  unocss: `import { defineConfig, presetWind4 } from 'unocss'
import { presetOds } from '@osmova/design-system/unocss'

export default defineConfig({
  presets: [presetWind4({ preflights: { reset: true } }), presetOds()],
})`,
  headless: `@import "@osmova/design-system/css";
@import "tailwindcss";
@import "@osmova/design-system/tailwind/theme.css";`,
}

test('core adapter pages show the alpha badge, install command, import order and docs links, without support percentages or a support matrix', async ({ page }) => {
  for (const [tab, order] of Object.entries(IMPORT_ORDER)) {
    await page.goto(`./#${tab}`)
    const panel = page.locator(`[data-test="ods-site-adapter-${tab}"]`)
    await expect(panel.locator('.q-badge')).toHaveText('Alpha')
    expect((await panel.locator('pre').allTextContents()).slice(0, 2)).toEqual(['pnpm add @osmova/design-system@alpha', order])
    await expect(panel.getByRole('link', { name: 'Package README' })).toHaveAttribute('href', /packages\/core\/README\.md$/)
    await expect(panel.getByRole('link', { name: 'Consumer guide' })).toHaveCount(tab === 'nuxt-ui' ? 1 : 0)
    await expect(panel).not.toContainText(/%|\bsupported\b|\bcovered\b/i)
  }
})

test('every core package path shown on the site is a package export', async ({ page }) => {
  const { exports } = JSON.parse(readFileSync(new URL('../../../../packages/core/package.json', import.meta.url), 'utf8'))
  for (const hook of ['ods-site-runtime', ...Object.keys(IMPORT_ORDER).map(tab => `ods-site-adapter-${tab}`)]) {
    await page.goto(`./#${hook.replace(/^ods-site-(adapter-)?/, '')}`)
    const text = await page.locator(`[data-test="${hook}"]`).innerText()
    const paths = [...text.matchAll(/@osmova\/design-system((?:\/[\w.-]*\w)*)/g)].map(match => `.${match[1]}`)
    expect(paths.length, hook).toBeGreaterThan(0)
    expect(paths.filter(path => !(path in exports)), hook).toEqual([])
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

test('links to demo pages focus that page heading once the slide has ended', async ({ page }) => {
  await page.goto('./#runtime')
  // Samples every frame from before the click: focus must not reach the heading while the slide runs.
  const slide = page.evaluate(() => new Promise<{ slid: boolean, early: boolean }>((resolve) => {
    let slid = false
    let early = false
    const started = performance.now()
    const frame = () => {
      const running = document.getAnimations().some(animation => (animation.effect as KeyframeEffect | null)?.target?.matches('.gallery-panels .q-panel'))
      if (running) {
        slid = true
        if (document.activeElement?.id === 'page-variants') early = true
      }
      if ((slid && !running) || performance.now() - started > 3000) return resolve({ slid, early })
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }))
  await page.locator('[data-test="ods-site-runtime"]').getByRole('link', { name: 'Variants' }).click()
  expect(await slide).toEqual({ slid: true, early: false })
  await expect(page.locator('#page-variants')).toBeFocused()
  await expectHeadingOnScreen(page, '#page-variants')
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

test.describe('on an iOS browser, where the drawer pins the scrolled page', () => {
  test.use({ userAgent: devices['iPhone 13'].userAgent })

  test('re-selecting the current page from the drawer focuses its heading on screen', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'the drawer overlays only on narrow screens')
    await page.goto('./#runtime')
    await page.evaluate(() => window.scrollTo(0, document.scrollingElement!.scrollHeight))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300)
    await page.getByRole('button', { name: 'Pages', exact: true }).click()
    await expect(page.locator('.gallery-nav')).toBeInViewport()
    await page.getByRole('tab', { name: 'Runtime', exact: true }).focus()
    await page.keyboard.press(' ')
    await expect(page.locator('.gallery-nav')).not.toBeInViewport()
    await expect(page.locator('#page-runtime')).toBeFocused()
    await expectHeadingOnScreen(page, '#page-runtime')
  })
})

// Checks the box rather than visibility, so visually hidden headings count too.
async function expectHeadingOnScreen(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!
  const header = (await page.locator('.gallery-header').boundingBox())!
  const viewport = page.viewportSize()!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.y).toBeGreaterThanOrEqual(header.y + header.height)
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
}
