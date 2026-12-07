import { expect, test, type Locator } from '@playwright/test'
import { applyShadcn } from './helpers'
import { byHook, native, paint } from './shadcn-browser'

const darker = (rendered: Awaited<ReturnType<typeof paint>>) =>
  rendered.background.reduce((sum, channel) => sum + channel, 0) < rendered.color.reduce((sum, channel) => sum + channel, 0)

async function bodyFontSize(locator: Locator) {
  return locator.evaluate(element => {
    const probe = document.createElement('span')
    probe.style.fontSize = 'var(--ods-font-size-body)'
    element.append(probe)
    const size = getComputedStyle(probe).fontSize
    probe.remove()
    return size
  })
}

for (const mode of ['light', 'dark'] as const) {
  test(`shadcn dark QBar keeps a dark surface on a ${mode} page`, async ({ page }) => {
    await page.goto('/#catalog')
    await applyShadcn(page, mode, 'neutral')
    const hooks = mode === 'dark' ? ['qds-bar-dark', 'qds-bar-standard'] : ['qds-bar-dark']
    for (const hook of hooks) {
      const bar = page.locator(byHook(hook))
      await expect(bar).toHaveClass(/q-bar--dark/)
      const rendered = await paint(bar)
      expect(darker(rendered), `${mode} ${hook} paints a dark surface under light ink`).toBe(true)
      expect(rendered.textContrast, `${mode} ${hook} text contrast`).toBeGreaterThanOrEqual(4.5)
    }
  })

  test(`shadcn horizontal card header keeps its action inline on a ${mode} page`, async ({ page }) => {
    await page.goto('/#components')
    await applyShadcn(page, mode, 'neutral')
    const header = page.locator(`${byHook('qds-card-header-action')} .ods-card__header`)
    const [text, action] = await Promise.all([header.locator('> .col').boundingBox(), header.locator('.q-btn--round').boundingBox()])
    const actionMiddle = action!.y + action!.height / 2
    expect(actionMiddle, `${mode} action shares the title row`).toBeGreaterThan(text!.y)
    expect(actionMiddle, `${mode} action shares the title row`).toBeLessThan(text!.y + text!.height)
    expect(action!.x, `${mode} action sits after the text column`).toBeGreaterThanOrEqual(text!.x + text!.width - 0.5)
    expect(await header.locator('.ods-text-muted').evaluate(element => getComputedStyle(element).fontWeight), `${mode} description keeps the body weight`)
      .toBe(await header.evaluate(element => getComputedStyle(element).fontWeight))
  })

  test(`shadcn local scheme islands keep legible native surfaces on a ${mode} page`, async ({ page }) => {
    await page.goto('/conformance.html')
    await applyShadcn(page, mode, 'neutral')
    for (const scheme of ['light', 'dark'] as const) {
      const group = page.locator(`[data-scheme="${scheme}"]`)
      const numeral = group.locator(`${native('time')} .q-time__clock-position:not(.q-time__clock-position--active)`).first()
      expect((await paint(numeral)).textContrast, `${mode} page, ${scheme} island clock numeral`).toBeGreaterThanOrEqual(4.5)
      const avatar = group.locator(`${native('list')} .q-avatar`).first()
      expect((await paint(avatar)).textContrast, `${mode} page, ${scheme} island list avatar initials`).toBeGreaterThanOrEqual(4.5)

      const bar = group.locator(native('bar'))
      const rendered = await paint(bar)
      expect(rendered.textContrast, `${mode} page, ${scheme} island native bar text`).toBeGreaterThanOrEqual(4.5)
      if (scheme === 'dark') expect(darker(rendered), `${mode} page, dark island native bar is dark`).toBe(true)
      const style = await bar.evaluate(element => {
        const { borderTopLeftRadius, borderLeftWidth, fontSize } = getComputedStyle(element)
        return { radius: parseFloat(borderTopLeftRadius), edge: parseFloat(borderLeftWidth), fontSize }
      })
      expect(style.radius, `${mode} page, ${scheme} island native bar keeps its radius inside a card`).toBeGreaterThan(0)
      expect(style.edge, `${mode} page, ${scheme} island native bar keeps its side edges inside a card`).toBeGreaterThan(0)
      expect(style.fontSize, `${mode} page, ${scheme} island native bar uses the body size`).toBe(await bodyFontSize(bar))
    }
  })
}

test('shadcn explicit dark QTable keeps a dark surface on a light page', async ({ page }) => {
  await page.goto('/#components')
  await applyShadcn(page, 'light', 'neutral')
  const table = page.locator(byHook('qds-table-official-modes'))
  await expect(table).toHaveClass(/q-table--dark/)
  for (const cell of [table.locator('th').first(), table.locator('td').first()]) {
    const rendered = await paint(cell)
    expect(darker(rendered), 'explicit dark table paints a dark surface').toBe(true)
    expect(rendered.textContrast, 'explicit dark table text contrast').toBeGreaterThanOrEqual(4.5)
  }
})
