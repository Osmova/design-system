import { expect, test, type Page } from '@playwright/test'
import { CANONICAL_VARIANTS, applyTheme, type Mode } from './helpers'

// A labelled field draws its label on its own line: never over a visible placeholder, value, chip or display value.
async function labelCollisions(page: Page, scope: string) {
  return page.locator(scope).first().evaluate((root) => {
    const visible = (el: Element) => {
      const style = getComputedStyle(el)
      const color = style.color.match(/[\d.]+/g)?.map(Number) ?? []
      return el.getClientRects().length > 0 && style.visibility !== 'hidden' && Number(style.opacity) > 0 && (color.length < 4 || color[3] > 0)
    }
    const textBox = (node: Node) => {
      const range = document.createRange()
      range.selectNodeContents(node)
      return range.getBoundingClientRect()
    }
    // The painted line: a single-line input centres its line box; a textarea starts at its content top.
    const lineBox = (el: HTMLInputElement | HTMLTextAreaElement) => {
      const rect = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      const top = rect.y + parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth)
      const height = rect.height - (top - rect.y) - parseFloat(style.paddingBottom) - parseFloat(style.borderBottomWidth)
      const line = el instanceof HTMLInputElement ? Math.min(parseFloat(style.lineHeight) || height, height) : height
      return new DOMRect(rect.x, top + (height - line) / 2 * Number(el instanceof HTMLInputElement), rect.width, line)
    }
    const inputPaint = (input: HTMLInputElement | HTMLTextAreaElement) => {
      if (input.value) return visible(input) ? [lineBox(input)] : []
      if (!input.matches(':placeholder-shown')) return []
      const placeholder = getComputedStyle(input, '::placeholder')
      const alpha = placeholder.color.match(/[\d.]+/g)?.map(Number)[3] ?? 1
      return alpha > 0 && Number(placeholder.opacity) > 0 && input.getClientRects().length ? [lineBox(input)] : []
    }
    // Sharing a line within 4px reads as one run of text, so it counts as a collision too.
    const overlap = (a: DOMRect, b: DOMRect) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > -4 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
    const out: string[] = []
    for (const field of root.querySelectorAll('.q-field--labeled')) {
      const label = field.querySelector(':scope > .q-field__inner .q-field__label')
      if (!label || !visible(label) || !label.textContent?.trim()) continue
      const labelBox = textBox(label)
      const native = field.querySelector(':scope > .q-field__inner .q-field__native')
      if (!native) continue
      const boxes: DOMRect[] = []
      if (native instanceof HTMLInputElement || native instanceof HTMLTextAreaElement) boxes.push(...inputPaint(native))
      else {
        for (const input of native.querySelectorAll<HTMLInputElement>('input.q-field__input')) boxes.push(...inputPaint(input))
        for (const chip of native.querySelectorAll('.q-chip')) boxes.push(chip.getBoundingClientRect())
        const walker = document.createTreeWalker(native, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (node.textContent?.trim() && !node.parentElement?.closest('.q-chip') && visible(node.parentElement!)) boxes.push(textBox(node))
        }
      }
      if (boxes.some(box => overlap(labelBox, box))) {
        out.push(`${field.closest('[data-test]')?.getAttribute('data-test') ?? ''} "${label.textContent.trim()}"`)
      }
    }
    return out
  })
}

for (const mode of ['light', 'dark'] as const satisfies Mode[]) {
  for (const variant of CANONICAL_VARIANTS) {
    test(`${variant} ${mode}: labelled fields keep the label off placeholders and values`, async ({ page }) => {
      await page.goto('/#forms')
      await applyTheme(page, mode, variant)
      for (const section of ['variants', 'states']) {
        expect.soft(await labelCollisions(page, `[data-test="qds-forms-${section}"]`), section).toEqual([])
      }
    })

    test(`${variant} ${mode}: composed fields keep their label space`, async ({ page }) => {
      await page.goto('/#forms')
      await applyTheme(page, mode, variant)
      for (const section of ['anatomy', 'compositions']) {
        expect.soft(await labelCollisions(page, `[data-test="qds-forms-${section}"]`), section).toEqual([])
      }
      for (const tab of ['components', 'catalog']) {
        await page.goto(`/#${tab}`)
        await applyTheme(page, mode, variant)
        expect.soft(await labelCollisions(page, '.q-page-container'), tab).toEqual([])
      }
    })
  }
}

// Beside-the-control labels keep each variant's start grammar, with a placeholder shown and on a one-line select.
for (const variant of CANONICAL_VARIANTS) {
  test(`${variant}: start labels keep their place beside a placeholder and a select`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/#components')
    await applyTheme(page, 'light', variant)
    const metrics = (hook: string) => page.locator(`[data-test="${hook}"] .qds-field--start`).evaluateAll((fields) => fields.map((field) => {
      const label = field.querySelector('.q-field__label')!
      const box = label.getBoundingClientRect()
      const control = field.querySelector('.q-field__control')!.getBoundingClientRect()
      const own = field.getBoundingClientRect()
      return {
        beside: box.right <= control.left + 0.5 && box.left >= own.left - 0.5,
        offset: Math.abs((box.top + box.bottom) / 2 - (control.top + control.bottom) / 2),
        size: getComputedStyle(label).fontSize,
        height: control.height,
      }
    }))
    const [plain] = await metrics('qds-field-start-form')
    const [placeholder, select] = await metrics('qds-field-start-composed')
    for (const item of [plain, placeholder, select]) expect(item.beside, 'start label sits whole beside the control').toBe(true)
    expect(Math.abs(placeholder.offset - plain.offset), 'placeholder field label sits like a plain start label').toBeLessThanOrEqual(1)
    expect(placeholder.size, 'placeholder field label keeps the start size').toBe(plain.size)
    expect(Math.abs(select.offset - plain.offset), 'select label sits like a plain start label').toBeLessThanOrEqual(1)
    expect(Math.abs(select.height - plain.height), 'select keeps the start field height').toBeLessThanOrEqual(0.5)
  })
}
