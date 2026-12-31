import { join } from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { installHelpers, seed, settle } from './support'

if (process.env.ODS_REGRESSION_EVIDENCE) test.use({ deviceScaleFactor: 3 })

const style = (loc: Locator, prop: string) => loc.evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), prop)

async function show(page: Page, part: string, variant: string, skin: string) {
  await page.evaluate(([part, variant, skin]) => {
    const { pair } = window as any
    pair.show(part)
    pair.variant(variant)
    pair.merge(skin)
  }, [part, variant, skin])
  await expect(page.locator('#merged')).toHaveText(skin)
  await expect(page.locator('html')).toHaveAttribute('data-ods-variant', variant)
}

async function open(page: Page, scheme: 'light' | 'dark', part: string, variant: string, skin: string) {
  await seed(page, { mode: scheme }, scheme)
  await page.goto('/pair')
  await page.waitForFunction(() => typeof (window as any).pair?.show === 'function')
  await show(page, part, variant, skin)
  await installHelpers(page)
}

async function picture(locator: Locator, name: string) {
  const dir = process.env.ODS_REGRESSION_EVIDENCE
  if (!dir || test.info().project.name !== 'chromium') return
  await locator.page().evaluate(() => document.fonts.ready.then(() => undefined))
  await locator.screenshot({ path: join(dir, `${name}.png`) })
}

const fields = ['SelectMenu', 'InputMenu', 'InputNumber', 'InputDate', 'InputTime', 'PIN (1)', 'PIN (2)', 'PIN (3)']
for (const [highlight, color] of ['error', 'success'].entries()) {
  test(`Default keeps Nuxt UI's ${color} highlight after merging either skin`, async ({ page }) => {
    await open(page, 'light', 'highlights', 'default', 'none')
    const paint = () => page.locator(`[data-highlight="${highlight}"] [data-slot=base]`).evaluateAll((els) => els.map((el) => {
      const css = getComputedStyle(el)
      return (window as any).ods.rgba(css.getPropertyValue('--tw-ring-color')) as number[]
    }))
    const baseline = await paint()
    const role = await page.evaluate((color) => (window as any).ods.rgba((window as any).ods.resolve(`var(--ui-${color})`)), color)
    expect(baseline).toEqual(fields.map(() => role))
    for (const skin of ['zen', 'ink', 'both']) {
      await show(page, 'highlights', 'default', skin)
      const actual = await paint()
      expect(actual).toHaveLength(fields.length)
      for (const [i, field] of fields.entries()) expect.soft(actual[i], `${skin} ${field}`).toEqual(baseline[i])
    }
  })
}

for (const scheme of ['light', 'dark'] as const) {
  test(`neutral soft and subtle alerts keep their Nuxt UI fill in Default and Zen ${scheme}`, async ({ page }) => {
    await open(page, scheme, 'page', 'default', 'none')
    for (const variant of ['default', 'zen']) {
      await show(page, 'page', variant, 'none')
      const paint = () => page.locator('[data-neutral-alert]').evaluateAll((els) => els.map((el) => (window as any).ods.rgba(getComputedStyle(el).backgroundColor)))
      const baseline = await paint()
      expect(baseline).toHaveLength(2)
      expect(baseline[0][3]).toBe(128)
      for (const skin of ['ink', 'both']) {
        await show(page, 'page', variant, skin)
        expect.soft(await paint(), `${variant} with ${skin}`).toEqual(baseline)
      }
    }
  })

  test(`Zen ${scheme} chosen solid buttons stay readable while held`, async ({ page }) => {
    await open(page, scheme, 'states', 'zen', 'both')
    const group = page.locator('#chosen-buttons')
    for (const [name, button] of [['toggle', group.getByRole('button', { name: 'Pinned' })], ['page', group.locator('[aria-current=page]')]] as const) {
      await button.hover()
      await settle(page)
      await page.mouse.down()
      try {
        await settle(page)
        const paint = await button.evaluate((el) => {
          const css = getComputedStyle(el)
          return { active: el.matches(':active'), contrast: (window as any).ods.contrast(css.color, css.backgroundColor) as number, fill: css.backgroundColor }
        })
        await picture(group, `07-zen-${scheme}-${name}`)
        expect.soft(paint.active, name).toBe(true)
        expect.soft(paint.contrast, `${name}: ${paint.fill}`).toBeGreaterThanOrEqual(4.5)
        console.log(`${scheme} ${name} held: ${paint.contrast}:1`)
      } finally {
        await page.mouse.up()
      }
    }
  })

  for (const variant of ['zen', 'ink']) {
    test(`${variant} ${scheme} solid alerts keep their close glyph visible at rest and on hover`, async ({ page }) => {
      await open(page, scheme, 'states', variant, 'both')
      const group = page.locator('#solid-alerts')
      const alerts = group.locator(':scope > [data-slot=root]')
      await expect(alerts).toHaveCount(5)
      await picture(group, `09-${variant}-${scheme}-rest`)
      for (const alert of await alerts.all()) {
        const title = await alert.locator('[data-slot=title]').textContent()
        const close = alert.getByRole('button', { name: 'Close' })
        const glyph = close.locator('[data-slot=leadingIcon]')
        await expect(glyph).toBeVisible()
        const ratio = async () => {
          const fg = await style(glyph, 'background-color')
          const bg = await style(alert, 'background-color')
          const wash = await style(close, 'background-color')
          return page.evaluate(([fg, bg, wash]) => {
            const { rgba, contrast } = (window as any).ods
            const top = rgba(wash) as number[]
            const composite = (rgba(bg) as number[]).slice(0, 3).map((c, i) => Math.round(c + (top[i] - c) * top[3] / 255))
            return contrast(fg, `rgb(${composite.join(', ')})`) as number
          }, [fg, bg, wash])
        }
        const rest = await ratio()
        expect.soft(rest, `${title} rest`).toBeGreaterThanOrEqual(3)
        await close.hover()
        await settle(page)
        const hover = await ratio()
        expect.soft(hover, `${title} hover`).toBeGreaterThanOrEqual(3)
        console.log(`${variant} ${scheme} ${title} close: ${rest}:1 rest, ${hover}:1 hover`)
        if (title === 'neutral') await picture(group, `09-${variant}-${scheme}-hover`)
        await page.mouse.move(0, 0)
        await settle(page)
      }
    })
  }
}

for (const [kind, tag] of [['page', 'A'], ['link', 'A'], ['button', 'BUTTON'], ['role-link', 'DIV'], ['role-button', 'DIV']] as const) {
  test(`Zen card (${kind}) lifts without moving its clickable edges`, async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 1250 })
    await open(page, 'light', 'states', 'zen', 'both')
    const group = page.locator('#linked-cards')
    const target = group.locator(`[data-card-target=${kind}]`)
    const card = kind === 'page' ? target.locator('..') : target
    expect(await target.evaluate((el) => el.tagName)).toBe(tag)
    await page.mouse.move(0, 0)
    await settle(page)
    const box = (await card.boundingBox())!
    const point = { x: box.x + box.width / 2, y: box.y + box.height - 1 }
    await page.mouse.move(point.x, point.y)
    const samples = await card.evaluate((el, { point, y }) => new Promise<{ hit: boolean, lift: number, outside: boolean }[]>((resolve) => {
      const samples: { hit: boolean, lift: number, outside: boolean }[] = []
      const target = el.querySelector('[data-card-target=page]') ?? el
      const hit = (at: number) => document.elementFromPoint(point.x, at)?.closest('[data-card-target]') === target
      const start = performance.now()
      function frame(now: number) {
        samples.push({ hit: hit(point.y), lift: y - el.getBoundingClientRect().y, outside: hit(y - 1) || hit(point.y + 2) })
        if (now - start < 400) requestAnimationFrame(frame)
        else resolve(samples)
      }
      requestAnimationFrame(frame)
    }), { point, y: box.y })
    await picture(group, `10-zen-light-${kind}`)
    console.log(`${kind}: ${samples.filter(({ hit }) => hit).length}/${samples.length} bottom-edge frames hit; max lift ${Math.max(...samples.map(({ lift }) => lift))}px`)
    expect.soft(samples.every(({ hit }) => hit), 'bottom edge stays clickable').toBe(true)
    expect.soft(samples.at(-1)?.outside, 'resting hit area does not grow').toBe(false)
    expect.soft(samples.at(-1)?.lift, 'card stays lifted').toBeCloseTo(2)
    await page.mouse.click(point.x, point.y)
    await expect.soft(target, 'actual bottom-edge click').toHaveAttribute('data-clicks', '1')
    await page.mouse.move(point.x, box.y + 1)
    await page.mouse.down()
    await settle(page)
    const topHit = await target.evaluate((el, { x, y }) => el.contains(document.elementFromPoint(x, y)), { x: point.x, y: box.y + 1 })
    expect.soft(topHit, 'top edge stays clickable while pressed').toBe(true)
    await page.mouse.up()
    await expect.soft(target, 'actual top-edge click').toHaveAttribute('data-clicks', '2')
  })
}

for (const role of ['link', 'button']) {
  test(`Zen card (role-${role}) leaves its nested menu and link clickable`, async ({ page }) => {
    await open(page, 'light', 'states', 'zen', 'zen')
    const card = page.locator(`[data-card-target=role-${role}]`)
    const actions = card.getByRole('button', { name: 'Note actions' })
    await actions.click({ timeout: 3000 })
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeVisible()
    await expect(card).toHaveAttribute('data-clicks', '0')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()
    await card.getByRole('link', { name: 'Related note' }).click({ timeout: 3000 })
    await expect(page).toHaveURL(new RegExp(`#related-${role}$`))
    await expect(card).toHaveAttribute('data-clicks', '0')
  })
}

test('Zen non-linked card leaves its controls clickable', async ({ page }) => {
  await open(page, 'light', 'states', 'zen', 'both')
  const card = page.locator('[data-card-plain]')
  const field = card.getByPlaceholder('Card field')
  await field.click()
  await expect(field).toBeFocused()
  await field.fill('Edited')
  await expect(field).toHaveValue('Edited')
  const button = card.getByRole('button', { name: 'Card button' })
  await button.click()
  await expect(button).toHaveAttribute('data-clicks', '1')
  const checkbox = card.getByRole('checkbox', { name: 'Card checkbox' })
  await checkbox.click()
  await expect(checkbox).toBeChecked()
  expect(await style(card, 'translate')).toBe('none')
  expect(await style(card, 'overflow')).toBe('hidden')
})

test('Ink touch leaves fields, checkboxes and radios at their resting paint', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, isMobile: true })
  try {
    await open(page, 'light', 'states', 'ink', 'ink')
    expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false)
    const field = page.getByPlaceholder('A field')
    const check = page.getByRole('checkbox', { name: 'A checkbox' })
    const radio = page.getByRole('radio', { name: 'One' })
    for (const [trigger, loc, prop] of [[field, field.locator('..'), '--_ods-nx-field-line-height'], [check, check, '--_ods-nx-check-box'], [radio, radio, '--_ods-nx-check-ring-mask']] as const) {
      const rest = await style(loc, prop)
      expect(rest, prop).not.toBe('')
      await trigger.tap()
      await trigger.evaluate((el) => (el as HTMLElement).blur())
      expect.soft(await style(loc, prop), prop).toBe(rest)
    }
  } finally {
    await page.close()
  }
})

test('Zen dark raises neutral buttons above dialogs and popovers', async ({ page }) => {
  for (const [part, name] of [['surfaces', 'dialog'], ['surface-popover', 'popover']]) {
    await open(page, 'dark', part, 'zen', 'both')
    const panel = page.getByRole('dialog')
    await expect(panel).toBeVisible()
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
    if (name === 'dialog') await picture(panel, '17-zen-dark-dialog')
    const colours = [await style(panel, 'background-color')]
    for (const name of ['Cancel', 'Save']) colours.push(await style(panel.getByRole('button', { name }), 'background-color'))
    const luma = await page.evaluate((colours) => colours.map((c) => {
      const [r, g, b] = (window as any).ods.rgba(c)
      return .2126 * r + .7152 * g + .0722 * b
    }), colours)
    console.log(`${name}, outline, solid: ${colours.join('; ')}`)
    for (const i of [1, 2]) expect.soft(luma[i], `${name}: ${colours[i]} on ${colours[0]}`).toBeGreaterThan(luma[0])
  }
})

test('Ink reduced motion stops popup and panel animations without merging Zen', async ({ page }) => {
  await open(page, 'light', 'popups', 'ink', 'ink')
  const duration = async (label: string, popup: Locator) => {
    await expect(popup).toBeVisible()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    expect.soft(parseFloat(await style(popup, 'animation-duration')), `${label} normally animates`).toBeGreaterThan(0)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect.soft(await style(popup, 'animation-duration'), label).toBe('0s')
  }
  const popups = page.locator('#pair [data-slot=content][data-state=open]')
  await expect(popups).toHaveCount(4)
  for (const [i, name] of ['Select', 'SelectMenu', 'InputMenu', 'Popover'].entries()) await duration(name, popups.nth(i))
  await open(page, 'light', 'motion-tooltip', 'ink', 'ink')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('button', { name: 'Tooltip' }).hover()
  await duration('Tooltip', page.locator('[data-slot=content][data-state=delayed-open]'))
  for (const panel of ['modal', 'slideover']) {
    await open(page, 'light', panel, 'ink', 'ink')
    await duration(panel, page.getByRole('dialog'))
  }
})
