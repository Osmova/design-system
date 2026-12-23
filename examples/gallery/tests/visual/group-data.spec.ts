import { expect, test, type Page } from '@playwright/test'
import { LEGACY_VARIANTS as CANONICAL_VARIANTS, resolvedColor } from './helpers'
import { MODES, byHook, parseColor, distance, contrast, settle, openApps, style } from './apps-helpers'

const openBase = async (page: Page, mode: string) => {
  await page.goto(`./#catalog?embed=1&preview=base&mode=${mode}`)
  await expect(page.locator(byHook('qds-stepper-horizontal'))).toBeVisible()
  await settle(page)
}

test.describe('apps', () => {
  for (const mode of MODES) {
    for (const variant of CANONICAL_VARIANTS) {
      test(`dashboard tiles carry value, label, state and sparkline (${mode} / ${variant})`, async ({ page }) => {
        await openApps(page, mode, variant)
        const tiles = page.locator(`${byHook('qds-apps-tiles')} .qds-tile`)
        await expect(tiles).toHaveCount(6)
        const roles = { alert: 'negative', warning: 'warning', positive: 'positive' } as const
        const sparkHeight = await page.locator('body').evaluate((body) => {
          const probe = document.createElement('span')
          probe.style.cssText = 'display:block;position:absolute;height:var(--qds-tile-spark-height)'
          body.append(probe)
          const height = probe.getBoundingClientRect().height
          probe.remove()
          return height
        })
        expect(sparkHeight, 'spark height token resolves').toBeGreaterThan(0)

        for (const tile of await tiles.all()) {
          const parts = await tile.evaluate((element) => {
            const read = (selector: string) => {
              const node = element.querySelector(selector) as HTMLElement
              const s = getComputedStyle(node)
              const r = node.getBoundingClientRect()
              return { size: Number.parseFloat(s.fontSize), weight: Number(s.fontWeight), color: s.color, width: r.width, height: r.height, left: r.left, right: r.right }
            }
            const spark = element.querySelector('.qds-tile__spark svg')!.getBoundingClientRect()
            const text = element.querySelector('.qds-tile__spark .qds-sr-only') as HTMLElement
            const tile = element.getBoundingClientRect()
            const surface = getComputedStyle(element)
            return {
              value: read('.qds-tile__value'),
              label: read('.qds-tile__label'),
              meta: read('.qds-tile__meta'),
              icon: read('.qds-tile__icon'),
              spark: { width: spark.width, height: spark.height, left: spark.left, right: spark.right },
              srText: { width: text.getBoundingClientRect().width, height: text.getBoundingClientRect().height, text: text.textContent ?? '' },
              tile: { left: tile.left, right: tile.right },
              background: surface.backgroundColor,
              radius: Number.parseFloat(surface.borderTopLeftRadius),
            }
          })
          const label = await tile.locator('.qds-tile__label').innerText()
          expect.soft(parts.value.size, `${label}: value leads the hierarchy`).toBeGreaterThan(parts.label.size)
          expect.soft(parts.value.weight, `${label}: value is emphasised`).toBeGreaterThanOrEqual(600)
          expect.soft(parts.meta.size, `${label}: meta is secondary`).toBeLessThanOrEqual(parts.label.size)
          expect.soft(parseColor(parts.background)[3], `${label}: tile paints an opaque surface`).toBe(1)
          for (const part of ['value', 'label', 'meta'] as const) {
            expect.soft(contrast(parts[part].color, parts.background), `${label}: ${part} text meets 4.5:1 on the tile`).toBeGreaterThanOrEqual(4.5)
          }
          expect.soft(parts.radius, `${label}: tile is rounded`).toBeGreaterThan(0)
          expect.soft(parts.spark.height, `${label}: sparkline uses the spark height token`).toBeCloseTo(sparkHeight, 0)
          expect.soft(parts.spark.left >= parts.tile.left - 0.5 && parts.spark.right <= parts.tile.right + 0.5, `${label}: sparkline stays inside the tile`).toBe(true)
          expect.soft(parts.srText.text, `${label}: sparkline has a text equivalent`).toMatch(/^Trend: /)
          expect.soft(parts.srText.width * parts.srText.height, `${label}: text equivalent is visually hidden`).toBeLessThanOrEqual(1)
          await expect(tile.locator('.qds-tile__spark svg'), `${label}: sparkline is hidden from AT`).toHaveAttribute('aria-hidden', 'true')
        }

        expect.soft(await style(tiles.nth(3), 'outline-style'), 'a neutral tile draws no tone ring').toBe('none')
        for (const [index, tone] of [[0, 'alert'], [1, 'warning'], [2, 'positive']] as const) {
          const tile = tiles.nth(index)
          await expect(tile).toHaveClass(new RegExp(`qds-tile--${tone}`))
          const [fg, soft] = [await resolvedColor(page, `--qds-fg-${roles[tone]}`), await resolvedColor(page, `--qds-surface-${roles[tone]}-soft`)]
          const icon = tile.locator('.qds-tile__icon')
          expect.soft(distance(await style(icon, 'color'), fg), `${tone} icon uses --qds-fg-${roles[tone]}`).toBeLessThanOrEqual(2)
          expect.soft(distance(await style(icon, 'background-color'), soft), `${tone} icon sits on --qds-surface-${roles[tone]}-soft`).toBeLessThanOrEqual(2)
          expect.soft(distance(await style(tile.locator('.qds-tile__meta'), 'color'), fg), `${tone} meta text carries the role colour`).toBeLessThanOrEqual(2)
          const role = await resolvedColor(page, `--qds-color-${roles[tone]}`)
          if (variant === 'ink') {
            // Ink frames are drawn: the tone is the pen colour, and only the alert leaves the ink.
            const [red, green, blue] = parseColor(await resolvedColor(page, `--qds-fg-${roles[tone]}`))
            const pen = [red, green, blue].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')
            expect.soft(await style(tile, 'border-image-source'), `${tone} tile is framed by its pen`).toContain(`%23${pen}`)
            await expect(tile.locator('.qds-tile__meta'), `${tone} meaning is spelled out in text`).toHaveText(/^(Critical|Warning|On track):/)
            continue
          }
          const ring = await tile.evaluate((element) => {
            const s = getComputedStyle(element)
            return { style: s.outlineStyle, width: Number.parseFloat(s.outlineWidth), offset: s.outlineOffset, color: s.outlineColor }
          })
          expect.soft(ring.style, `${tone} tile draws a tone ring`).toBe('solid')
          expect.soft(ring.width, `${tone} ring is at least a hairline`).toBeGreaterThanOrEqual(1)
          expect.soft(ring.offset, `${tone} ring sits on the tile edge`).toBe('-1px')
          expect.soft(distance(ring.color, role), `${tone} ring ${ring.color} uses --qds-color-${roles[tone]}`).toBeLessThanOrEqual(3)
          await expect(tile.locator('.qds-tile__meta'), `${tone} meaning is spelled out in text`).toHaveText(/^(Critical|Warning|On track):/)
        }
      })
    }
  }

  test('dashboard tile grid reflows without horizontal overflow', async ({ page }) => {
    await openApps(page)
    const grid = page.locator(byHook('qds-apps-tiles'))
    const columns = async () =>
      grid.locator('.qds-tile').evaluateAll((tiles) => new Set(tiles.map((tile) => Math.round(tile.getBoundingClientRect().top))).size)
    const initial = page.viewportSize()!
    if (initial.width >= 1024) expect.soft(6 / (await columns()), 'desktop fits at least three tiles per row').toBeGreaterThanOrEqual(3)

    for (const width of [initial.width, 768, 393]) {
      await page.setViewportSize({ width, height: initial.height })
      await settle(page)
      const readOverflow = () => grid.evaluate((element) => ({
        grid: element.scrollWidth - element.clientWidth,
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        tiles: [...element.children].map((tile) => tile.scrollWidth - tile.clientWidth),
      }))
      // Quasar debounces layout resizing before its CSS transition starts.
      await expect.poll(async () => {
        const overflow = await readOverflow()
        return Math.max(overflow.grid, overflow.page, ...overflow.tiles)
      }, { message: `${width}px responsive layout finishes without overflow` }).toBeLessThanOrEqual(0)
      const overflow = await readOverflow()
      expect.soft(overflow.grid, `${width}px grid does not scroll horizontally`).toBeLessThanOrEqual(0)
      expect.soft(overflow.page, `${width}px page does not scroll horizontally`).toBeLessThanOrEqual(0)
      for (const [index, tile] of overflow.tiles.entries()) expect.soft(tile, `${width}px tile ${index} does not overflow`).toBeLessThanOrEqual(0)
      const rows = await grid.locator('.qds-tile').evaluateAll((tiles) => {
        const byRow = new Map<number, number[]>()
        for (const tile of tiles) {
          const top = Math.round(tile.getBoundingClientRect().top)
          byRow.set(top, [...(byRow.get(top) ?? []), tile.querySelector('.qds-tile__value')!.getBoundingClientRect().top])
        }
        return [...byRow.values()]
      })
      for (const values of rows) expect.soft(Math.max(...values) - Math.min(...values), `${width}px values in a row share a top`).toBeLessThanOrEqual(1)
    }
    expect.soft(await grid.evaluate((element) => getComputedStyle(element).display), 'tile grid is a CSS grid').toBe('grid')
  })

  test('dialog stepper header fits a 393px screen', async ({ page }) => {
    await openApps(page)
    await page.setViewportSize({ width: 393, height: page.viewportSize()!.height })
    await page.locator(byHook('qds-apps-dialog-trigger')).click()
    const header = page.locator(`${byHook('qds-apps-dialog-stepper')} .q-stepper__header`)
    await expect(header).toBeVisible()
    await settle(page)
    const fit = await header.evaluate((element) => {
      const frame = element.getBoundingClientRect()
      const tabs = [...element.querySelectorAll('.q-stepper__tab')].map((tab) => tab.getBoundingClientRect())
      return { overflow: element.scrollWidth - element.clientWidth, outside: tabs.filter((tab) => tab.left < frame.left - 0.5 || tab.right > frame.right + 0.5).length, tabs: tabs.length }
    })
    expect(fit.tabs, 'three steps').toBe(3)
    expect.soft(fit.overflow, 'stepper header does not scroll horizontally').toBeLessThanOrEqual(0)
    expect.soft(fit.outside, 'every step stays inside the header').toBe(0)
    await expect(header, 'narrow screens contract the step labels').toHaveClass(/q-stepper__header--contracted/)
    const caption = page.locator(byHook('qds-apps-dialog-step-caption'))
    await expect(caption, 'contracted steps keep a named step caption').toHaveText('Step 1 of 3 · Source')
    await expect(caption).toHaveAttribute('aria-live', 'polite')
    await page.locator(`${byHook('qds-apps-dialog')} .q-card__actions .q-btn`).last().click()
    await expect(caption, 'the caption follows the step').toHaveText('Step 2 of 3 · Configure')
  })

  for (const mode of MODES) {
    test(`base data anatomy follows the shared grammar (${mode})`, async ({ page }) => {
      await openBase(page, mode)
      const token = (name: string) => resolvedColor(page, name)

      const stepper = page.locator(byHook('qds-stepper-horizontal'))
      const dot = await stepper.locator('.q-stepper__dot').first().boundingBox()
      expect.soft(dot?.width, 'step indicator is 32px').toBeCloseTo(32, 0)
      const pending = stepper.locator('.q-stepper__tab:not(.q-stepper__tab--active, .q-stepper__tab--done, .q-stepper__tab--error) .q-stepper__dot').first()
      if (await pending.count()) expect.soft(distance(await style(pending, 'background-color'), await token('--qds-surface-muted')), 'pending indicator sits on the muted fill').toBeLessThanOrEqual(2)
      const done = stepper.locator('.q-stepper__tab--done .q-stepper__dot').first()
      if (await done.count()) expect.soft(distance(await style(done, 'background-color'), await token('--qds-color-primary')), 'done indicator uses primary').toBeLessThanOrEqual(2)
      expect.soft(Number(await style(stepper.locator('.q-stepper__title').first(), 'font-weight')), 'step title is 500').toBe(500)

      const rail = await page.locator(`${byHook('qds-timeline')} .q-timeline__dot`).first().evaluate((node) => getComputedStyle(node, '::after').width)
      expect.soft(Number.parseFloat(rail), 'timeline rail is a hairline').toBeCloseTo(1, 0)

      const bubble = page.locator(`${byHook('qds-chat-received')} .q-message-text`).first()
      expect.soft(distance(await style(bubble, 'background-color'), await token('--qds-surface-muted')), 'received bubble uses the muted fill').toBeLessThanOrEqual(2)
      for (const corner of ['border-top-left-radius', 'border-bottom-left-radius', 'border-bottom-right-radius']) {
        expect.soft(Number.parseFloat(await style(bubble, corner)), `bubble ${corner} is the box radius (no tail)`).toBeCloseTo(12, 0)
      }

      const tree = page.locator(byHook('qds-tree-primary'))
      const selected = tree.locator('.q-tree__node--selected').first()
      if (await selected.count()) {
        expect.soft(await selected.evaluate((node) => getComputedStyle(node, '::after').content), 'selection has no rail').toBe('none')
        expect.soft(Number.parseFloat(await style(selected, 'border-top-left-radius')), 'tree row radius is 6').toBeCloseTo(6, 0)
      }

      expect.soft(distance(await style(page.locator(byHook('qds-catalog-skeleton')), 'background-color'), await token('--qds-surface-muted')), 'skeleton uses the muted fill').toBeLessThanOrEqual(2)

      const banner = page.locator(byHook('qds-banner'))
      expect.soft(await style(banner, 'border-top-style'), 'banner has no edge').toBe('none')
      expect.soft(Number.parseFloat(await style(banner, 'border-top-left-radius')), 'banner uses the box radius').toBeCloseTo(12, 0)

      const avatar = page.locator(byHook('qds-avatar'))
      expect.soft((await avatar.boundingBox())?.width, 'avatar defaults to 32px').toBeCloseTo(32, 0)
      expect.soft(Number(await style(avatar, 'font-weight')), 'avatar initials are 500').toBe(500)

      await page.goto(`./#components?embed=1&preview=base&mode=${mode}`)
      const section = page.locator(`${byHook('qds-card-default')} > .q-card__section--vert`)
      expect.soft(await style(section, 'padding-inline-start'), 'card sections pad 24').toBe('24px')
    })
  }
})
