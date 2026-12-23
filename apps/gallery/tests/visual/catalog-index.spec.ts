import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const inventory = JSON.parse(readFileSync(join(root, 'packages/quasar/catalog/native-inventory.json'), 'utf8')) as {
  exports: Array<{ name: string, disposition: string, stories?: string[] }>
  visualPlugins: Array<{ name: string, stories?: string[] }>
}
const inventoryStory = new Map([...inventory.exports, ...inventory.visualPlugins].map(item => [item.name, item.stories?.[0]]))
const core = inventory.exports.filter(item => item.disposition === 'core').map(item => item.name)
const plugins = inventory.visualPlugins.map(item => item.name)

function storyTitles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return storyTitles(path)
    if (!entry.name.endsWith('.stories.ts')) return []
    return [...readFileSync(path, 'utf8').matchAll(/title: '(Components\/[^']+)'/g)].map(match => match[1])
  })
}
const storyFamily = new Map(storyTitles(join(root, 'apps/storybook/stories')).map((title) => {
  const parts = title.split('/')
  return [parts.at(-1)!, parts.slice(1, -1).join('/')]
}))
const storyId = (family: string, name: string) =>
  `components-${family}-${name}--playground`.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-')

test.describe('ODS catalog index', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#catalog')
    await expect(page.locator('[data-test="qds-catalog-index"]')).toBeVisible()
  })

  test('lists every core component and visual plugin from the inventory', async ({ page }) => {
    expect(core.length).toBeGreaterThanOrEqual(73)
    const listed = await page.locator('[data-catalog-entry]').evaluateAll(items => items.map(item => item.getAttribute('data-catalog-entry')))
    expect([...listed].sort()).toEqual([...core, ...plugins].sort())
  })

  test('every component entry resolves to a rendered sample on the page', async ({ page }) => {
    for (const name of core) {
      const sample = page.locator(`[data-catalog-sample~="${name}"]`).first()
      await expect(sample, `${name} sample`).toBeAttached()
      expect(await sample.evaluate(element => element.getBoundingClientRect().height), `${name} sample renders`).toBeGreaterThan(0)
    }
    for (const name of plugins) {
      await expect(page.locator(`[data-catalog-entry="${name}"] [data-test="qds-catalog-index-sample"]`)).toHaveAttribute('href', '#plugins')
    }
  })

  test('a sample link scrolls its sample into view and records it in the hash', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('[data-catalog-entry="QTable"] [data-test="qds-catalog-index-sample"]').click()
    const sample = page.locator('[data-catalog-sample~="QTable"]')
    await expect(sample).toBeInViewport()
    await expect(sample).toBeFocused()
    expect(new URL(page.url()).hash).toBe('#catalog?sample=QTable')
    const jump = await page.locator('[data-test="qds-catalog-jump"]').boundingBox()
    const target = await sample.boundingBox()
    expect(target!.y, 'sample clears the sticky jump bar').toBeGreaterThanOrEqual(jump!.y + jump!.height)
  })

  test('a plugin link opens the plugins page', async ({ page }) => {
    await page.locator('[data-catalog-entry="Notify"] [data-test="qds-catalog-index-sample"]').click()
    await expect(page).toHaveURL(/#plugins$/)
  })

  test('the filter narrows the list and reports empty results', async ({ page }) => {
    const filter = page.locator('input[data-test="qds-catalog-index-filter"]')
    await filter.fill('q-btn')
    const narrowed = await page.locator('[data-catalog-entry]').evaluateAll(items => items.map(item => item.getAttribute('data-catalog-entry')))
    expect(narrowed).toEqual(['QBtn', 'QBtnDropdown', 'QBtnGroup', 'QBtnToggle'])
    await expect(page.locator('[data-test="qds-catalog-index-count"]')).toContainText(`4 of ${core.length + plugins.length}`)
    await expect(page.locator('[data-catalog-jump="Forms"]')).toBeDisabled()
    await filter.fill('no such component')
    await expect(page.locator('[data-catalog-entry]')).toHaveCount(0)
    await expect(page.locator('[data-test="qds-catalog-index-empty"]')).toBeVisible()
  })

  test('the family jump bar stays pinned while the page scrolls', async ({ page }) => {
    const jump = page.locator('[data-test="qds-catalog-jump"]')
    const before = await jump.boundingBox()
    await page.locator('[data-catalog-sample~="QUploader"]').scrollIntoViewIfNeeded()
    await expect(jump).toBeInViewport()
    const after = await jump.boundingBox()
    expect(after!.y).toBeGreaterThanOrEqual(0)
    expect(after!.y).toBeLessThanOrEqual(before!.y)
  })

  test('Storybook links follow the Components/<Family>/<QName> Playground id rule', async ({ page }) => {
    const links = await page.locator('[data-catalog-entry]').evaluateAll(items => items.map(item => ({
      name: item.getAttribute('data-catalog-entry')!,
      family: item.closest('[data-catalog-family]')!.getAttribute('data-catalog-family')!,
      href: item.querySelector('[data-test="qds-catalog-index-storybook"]')!.getAttribute('href')!,
    })))
    expect(links).toHaveLength(core.length + plugins.length)
    for (const { name, family, href } of links) {
      expect(href, name).toBe(`storybook/?path=/story/${storyId(family, name)}`)
      const titled = storyFamily.get(name)
      if (titled) expect(family, `${name} family matches its Storybook title`).toBe(titled)
      const story = inventoryStory.get(name)
      if (story) expect(story, `${name} links the inventory story`).toBe(`Components/${family}/${name}`)
    }
  })
})
