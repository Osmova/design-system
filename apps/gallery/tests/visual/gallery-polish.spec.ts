import { expect, test, type Page } from '@playwright/test'
import { applyTheme, resolvedColor, type Mode, type Variant } from './helpers'

// Gallery-only layout polish: demo copy, artwork and spacing owned by the example app.
const VARIANTS: Variant[] = ['win', 'default', 'shadcn', 'glass', 'zen', 'one', 'term', 'ink']
const MODES: Mode[] = ['light', 'dark']
const byHook = (hook: string) => `[data-test="${hook}"]`

async function open(page: Page, route: string, mode: Mode, variant: Variant) {
  await page.goto(`/#${route}`)
  await applyTheme(page, mode, variant)
}

for (const variant of VARIANTS) for (const mode of MODES) {
  test.describe(`gallery polish ${variant}/${mode}`, () => {
    test('catalog badge hugs its text and the intro banner keeps the package radius', async ({ page }) => {
      await open(page, 'catalog', mode, variant)
      const badge = page.locator('.catalog-heading .q-badge')
      const { width, heading } = await badge.evaluate((element) => ({
        width: element.getBoundingClientRect().width,
        heading: element.parentElement!.getBoundingClientRect().width,
      }))
      expect(width, 'badge is a pill, not a full-width bar').toBeLessThan(heading / 2)

      const radii = await page.locator('.catalog-section .q-banner').evaluateAll((banners) =>
        banners.map((banner) => getComputedStyle(banner).borderTopLeftRadius))
      expect(radii.length).toBeGreaterThan(1)
      expect(new Set(radii).size, 'every catalog banner shares one radius').toBe(1)
    })

    test('carousel artwork keeps its title box inside the cover crop', async ({ page }) => {
      await open(page, 'catalog', mode, variant)
      const { markup, width, height } = await page.locator(`${byHook('qds-carousel')} .q-carousel__slide`).first().evaluate((slide) => {
        const rect = slide.getBoundingClientRect()
        return { markup: decodeURIComponent((slide as HTMLElement).style.backgroundImage), width: rect.width, height: rect.height }
      })
      const box = markup.match(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" rx="32"/)
      expect(box, 'baked title box present').not.toBeNull()
      const [x, y, w, h] = box!.slice(1).map(Number)
      const scale = Math.max(width / 960, height / 540)
      const crop = { left: (960 - width / scale) / 2, right: (960 + width / scale) / 2, top: (540 - height / scale) / 2, bottom: (540 + height / scale) / 2 }
      expect(x, 'box starts inside the crop').toBeGreaterThanOrEqual(crop.left)
      expect(x + w, 'box ends inside the crop').toBeLessThanOrEqual(crop.right)
      expect(y, 'box top inside the crop').toBeGreaterThanOrEqual(crop.top)
      expect(y + h, 'box bottom inside the crop').toBeLessThanOrEqual(crop.bottom)
    })

    test('vertical carousel text clears its controls', async ({ page }) => {
      await open(page, 'catalog', mode, variant)
      const geometry = await page.locator(byHook('qds-carousel-vertical')).evaluate((carousel) => {
        const slide = carousel.querySelector('.q-carousel__slide')!
        const range = document.createRange()
        range.selectNodeContents(slide)
        const controls = [...carousel.querySelectorAll('.q-carousel__control .q-btn')].map((button) => button.getBoundingClientRect().right)
        return { text: range.getBoundingClientRect().left, controls: Math.max(...controls) }
      })
      expect(geometry.text, 'slide text starts after the left controls').toBeGreaterThanOrEqual(geometry.controls)
    })

    test('state proof tiles keep a gap above the carousel', async ({ page }) => {
      await open(page, 'catalog', mode, variant)
      const gap = await page.evaluate(() => {
        const proof = document.querySelector('[data-test="qds-img-error"]')!.closest('.catalog-grid')!
        const carousel = document.querySelector('[data-test="qds-carousel"]')!
        return carousel.getBoundingClientRect().top - proof.getBoundingClientRect().bottom
      })
      expect(gap).toBeGreaterThanOrEqual(8)
    })

    test('forms copy is variant neutral and the verification code stays on one row', async ({ page }) => {
      await open(page, 'forms', mode, variant)
      await expect(page.locator(byHook('qds-forms-variants'))).not.toContainText(/Fluent|Osmova/)
      const boxes = page.locator(`${byHook('qds-forms-pin')} > .q-field`)
      await expect(boxes).toHaveCount(6)
      const tops = await boxes.evaluateAll((fields) => fields.map((field) => Math.round(field.getBoundingClientRect().top)))
      expect(new Set(tops).size, 'six digits share one row').toBe(1)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow).toBeLessThanOrEqual(1)
    })

    test('apps copy names no variant and the tiles leave no orphan row', async ({ page }) => {
      await open(page, 'apps', mode, variant)
      await expect(page.locator(byHook('qds-apps-subpage'))).not.toContainText(/Fluent|underline/)
      const rows = await page.locator(`${byHook('qds-apps-tiles')} .ods-tile`).evaluateAll((tiles) => {
        const counts = new Map<number, number>()
        for (const tile of tiles) {
          const top = Math.round(tile.getBoundingClientRect().top)
          counts.set(top, (counts.get(top) ?? 0) + 1)
        }
        return [...counts.values()]
      })
      expect(rows.at(-1)! > 1 || rows.every((count) => count === 1), `no orphan tile row (${rows.join('+')})`).toBe(true)
    })

    test('standalone outlined field aligns with the card content column', async ({ page }) => {
      await open(page, 'components', mode, variant)
      const columns = await page.evaluate(() => {
        const standalone = document.querySelector('[data-test="qds-control-input-standalone"] .q-field')!.getBoundingClientRect().left
        const card = [...document.querySelectorAll('.q-card')].find((element) => element.querySelector('[data-test="qds-field-start-form"]'))!
        const style = getComputedStyle(card)
        return { standalone, content: card.getBoundingClientRect().left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth) }
      })
      expect(Math.abs(columns.standalone - columns.content), 'within a card border width').toBeLessThanOrEqual(2)
    })

    test('floating-label captions and the table header slot keep their spacing', async ({ page }) => {
      await open(page, 'components', mode, variant)
      const gap = await page.evaluate(() => {
        const caption = document.querySelector('[data-test="qds-field-float-value"] > div')!.getBoundingClientRect()
        const label = document.querySelector('[data-test="qds-field-float-value"] .q-field')!.getBoundingClientRect()
        return label.top - caption.bottom
      })
      expect(gap, 'caption clears the floated label').toBeGreaterThanOrEqual(8)
      const children = await page.evaluate(() => {
        const top = document.querySelector('[data-test="qds-table-official-modes"] .ods-demo-table-top')!
        const left = top.getBoundingClientRect().left
        return [...top.children].map((child) => {
          const rect = child.getBoundingClientRect()
          return { indent: Math.round(rect.left - left), top: rect.top, bottom: rect.bottom }
        })
      })
      expect(children[0].indent, 'title starts on the slot edge').toBe(0)
      if (children[1].top >= children[0].bottom) expect(children[1].indent, 'wrapped controls start on the slot edge').toBe(0)
    })

    test('pagination keeps a gap under the table', async ({ page }) => {
      await open(page, 'components', mode, variant)
      const gap = await page.evaluate(() => {
        const table = document.querySelector('[data-test="qds-table-no-chrome"]')!.getBoundingClientRect()
        const pagination = document.querySelector('[data-test="qds-pagination"]')!.getBoundingClientRect()
        return pagination.top - table.bottom
      })
      expect(gap).toBeGreaterThanOrEqual(12)
    })

    test('catalog option groups share one selection colour', async ({ page }) => {
      await open(page, 'catalog', mode, variant)
      const colours = await page.evaluate(() => ['qds-catalog-option-radio', 'qds-catalog-option-checkbox'].map((hook) => {
        const inner = document.querySelector(`[data-test="${hook}"] :is(.q-checkbox__inner--truthy, .q-radio__inner--truthy)`)
        return inner?.className.match(/\btext-[\w-]+/)?.[0] ?? 'unchecked'
      }))
      expect(colours, 'both groups have a checked option').not.toContain('unchecked')
      expect(new Set(colours).size, `one selection colour (${colours.join(', ')})`).toBe(1)
    })

    test('catalog tab panels keep package padding and progress tracks follow the scheme', async ({ page }) => {
      await open(page, 'catalog', mode, variant)
      // 0.12 panels may be flush; content must still not be clipped: padding plus the parent's clip margin covers a focus ring.
      const room = await page.locator(`${byHook('qds-tab-panels')} .q-tab-panel`).first().evaluate((panel) => {
        const parent = panel.closest('.q-panel-parent')!
        const style = getComputedStyle(panel)
        const ring = parseFloat(style.getPropertyValue('--ods-focus-ring-width')) + parseFloat(style.getPropertyValue('--ods-focus-ring-offset'))
        const margin = parseFloat(getComputedStyle(parent).overflowClipMargin) || 0
        return { inline: Math.min(parseFloat(style.paddingLeft), parseFloat(style.paddingRight)) + margin, block: parseFloat(style.paddingTop) + margin, ring }
      })
      expect(room.inline, 'gallery panel reset stays on the outer panels: no inline clipping').toBeGreaterThanOrEqual(room.ring)
      expect(room.block, 'gallery panel reset stays on the outer panels: no block clipping').toBeGreaterThanOrEqual(room.ring)
      for (const hook of ['qds-knob', 'qds-circular-progress']) {
        const track = await page.locator(`${byHook(hook)} .q-circular-progress__track`).evaluate((element) => element.getAttribute('class'))
        expect(track, `${hook} track follows the scheme separator`).toMatch(mode === 'dark' ? /\btext-dark-separator\b/ : /\btext-separator\b/)
      }
    })

    test('window stage is a bounded panel in both modes', async ({ page }) => {
      await open(page, 'window', mode, variant)
      const width = await page.locator(byHook('qds-window-stage')).evaluate((stage) => getComputedStyle(stage).borderTopWidth)
      expect(width).not.toBe('0px')
    })
  })
}

for (const mode of MODES) {
  test(`zen/${mode} shell text is legible and soft shadows are not cut at the panel edge`, async ({ page }) => {
    await open(page, 'forms', mode, 'zen')
    const muted = await resolvedColor(page, '--ods-fg-muted')
    for (const label of ['.gallery-title__sub', '.gallery-nav__header']) {
      await expect(page.locator(label).first()).toHaveCSS('opacity', '1')
      await expect(page.locator(label).first()).toHaveCSS('color', muted)
    }
    const shell = await page.evaluate(() => {
      const card = document.querySelector('.gallery-panels .q-card')!
      const insets: number[] = []
      for (let parent = card.parentElement; parent && !parent.matches('.gallery-page'); parent = parent.parentElement) {
        if (getComputedStyle(parent).overflowX !== 'visible') insets.push(card.getBoundingClientRect().left - parent.getBoundingClientRect().left)
      }
      return { insets, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }
    })
    expect(shell.insets.length).toBeGreaterThan(0)
    for (const inset of shell.insets) expect(inset, 'a clipping panel leaves the shadow its gutter').toBeGreaterThanOrEqual(12)
    expect(shell.overflow).toBeLessThanOrEqual(0)
  })

  test(`zen/${mode} catalog samples clear the corner of their frame`, async ({ page }) => {
    await open(page, 'catalog', mode, 'zen')
    const frames = await page.locator('.catalog-demo').evaluateAll((demos) => demos.map((demo) => {
      const { borderTopLeftRadius, paddingLeft } = getComputedStyle(demo)
      return parseFloat(borderTopLeftRadius) * (1 - Math.SQRT1_2) - parseFloat(paddingLeft)
    }))
    expect(frames.length).toBeGreaterThan(0)
    expect(Math.max(...frames), 'the curve ends before the sample starts').toBeLessThanOrEqual(0)
  })
}

test('loading placeholder artwork is scheme neutral', async ({ request }) => {
  const svg = await (await request.get('/ods-media-loading.svg')).text()
  const fills = [...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{3,6})"/gi)].map((match) => match[1].toLowerCase())
  expect(fills.length).toBeGreaterThan(0)
  expect(new Set(fills), 'only the mid grey, translucent on rects').toEqual(new Set(['#808080']))
})

test('compact timeline icon stays inside its demo frame', async ({ page }) => {
  await open(page, 'catalog', 'light', 'win')
  const geometry = await page.locator(byHook('qds-timeline-dense')).evaluate((timeline) => {
    const frame = timeline.closest('.catalog-demo')!.getBoundingClientRect()
    const dots = [...timeline.querySelectorAll('.q-timeline__dot')].map((dot) => dot.getBoundingClientRect().left)
    return { frame: frame.left, dot: Math.min(...dots) }
  })
  expect(geometry.dot).toBeGreaterThanOrEqual(geometry.frame)
})
