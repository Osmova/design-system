import { expect, test } from '@playwright/test'
import { LEGACY_VARIANTS as CANONICAL_VARIANTS, resolvedColor } from './helpers'
import { MODES, byHook, distance, openApps, box, style, escapeCloses } from './apps-helpers'

test.describe('apps', () => {
  for (const variant of CANONICAL_VARIANTS) {
    test(`split button joins its segments behind one divider (${variant})`, async ({ page }) => {
      await openApps(page, 'light', variant)
      const split = page.locator(`${byHook('qds-apps-split')} .q-btn-dropdown--split`)
      const current = split.locator('.q-btn-dropdown--current')
      const arrow = split.locator('.q-btn-dropdown__arrow-container')
      const [main, chevron] = [await box(current), await box(arrow)]
      expect.soft(Math.abs(main.y - chevron.y), 'segments share a row').toBeLessThanOrEqual(1)
      expect.soft(Math.abs(main.height - chevron.height), 'segments share a height').toBeLessThanOrEqual(1)
      expect.soft(chevron.x - (main.x + main.width), 'segments meet without a gap').toBeLessThanOrEqual(0.5)
      expect.soft(chevron.x - (main.x + main.width), 'segments overlap at most a hairline').toBeGreaterThanOrEqual(-2)
      expect.soft(chevron.width, 'chevron segment stays narrower than the action').toBeLessThan(main.width)

      const radii = (locator: Locator) =>
        locator.evaluate((element) => {
          const s = getComputedStyle(element)
          return [s.borderStartStartRadius, s.borderStartEndRadius, s.borderEndStartRadius, s.borderEndEndRadius].map((value) => Number.parseFloat(value) || 0)
        })
      const [ms, me, mes, mee] = await radii(current)
      const [cs, ce, ces, cee] = await radii(arrow)
      expect.soft(me + mee, 'action segment squares its inner corners').toBe(0)
      expect.soft(cs + ces, 'chevron segment squares its inner corners').toBe(0)
      expect.soft(ms > 0 && mes > 0 && ce > 0 && cee > 0, 'outer corners stay rounded').toBe(true)

      const divider = Number.parseFloat(await style(arrow, 'border-inline-start-width'))
      expect.soft(divider, 'a single hairline divider separates the chevron').toBeGreaterThan(0)
      expect.soft(divider, 'divider stays a hairline').toBeLessThanOrEqual(1)
      const actionEdge = Number.parseFloat(await style(current, 'border-inline-end-width')) || 0
      expect.soft(main.x + main.width - chevron.x, 'the chevron divider covers the action edge so one hairline shows').toBeGreaterThanOrEqual(actionEdge - 0.5)
      expect.soft(await style(arrow, 'border-bottom-color'), 'segments share the elevation border').toBe(await style(current, 'border-bottom-color'))
    })
  }

  test('split button follows the menu keyboard model', async ({ page }, testInfo) => {
    await openApps(page)
    const block = page.locator(byHook('qds-apps-split'))
    const current = block.locator('.q-btn-dropdown--current')
    const arrow = block.locator('.q-btn-dropdown__arrow-container')
    const status = page.locator(byHook('qds-apps-split-status'))
    const menu = page.locator(`[role="menu"]${byHook('qds-apps-split-menu')}`)

    await current.focus()
    await page.keyboard.press('Enter')
    await expect(status, 'Enter runs the primary action').toHaveText('Deploy to production started.')
    await expect(menu, 'primary action does not open the menu').toHaveCount(0)

    await expect(arrow).toHaveAttribute('aria-haspopup', 'menu')
    await expect(arrow).toHaveAccessibleName('More deploy actions')
    await arrow.focus()
    await page.keyboard.press('Space')
    await expect(menu, 'Space opens the menu').toBeVisible()
    await expect(arrow).toHaveAttribute('aria-expanded', 'true')

    const items = menu.locator('[role="menuitemradio"], [role="menuitem"]')
    await expect(items).toHaveCount(5)
    await expect(menu.getByRole('menuitemradio'), 'deploy targets are a radio set').toHaveCount(4)
    await expect(menu.getByRole('menuitemradio', { checked: true }), 'the current target is checked').toHaveText(/Deploy to production/)
    await expect(items.nth(0), 'opening focuses the first row').toBeFocused()

    await page.keyboard.press('ArrowDown')
    await expect(items.nth(1), 'ArrowDown moves to the next row').toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(items.nth(0), 'ArrowUp moves back').toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(items.nth(4), 'ArrowUp wraps to the last row').toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(items.nth(0), 'ArrowDown wraps to the first row').toBeFocused()
    await page.keyboard.press('End')
    await expect(items.nth(4), 'End jumps to the last row').toBeFocused()
    await page.keyboard.press('Home')
    await expect(items.nth(0), 'Home jumps to the first row').toBeFocused()
    await page.keyboard.press('Tab')
    await expect(items.nth(1), 'Tab stays a secondary path to the next row').toBeFocused()
    await page.keyboard.press('Enter')
    await expect(menu, 'Enter activates and closes').toHaveCount(0)
    await expect(current, 'the chosen action becomes primary').toHaveText('Deploy to staging')
    await expect(status).toHaveText('Deploy to staging started.')

    await arrow.focus()
    await page.keyboard.press('Enter')
    await expect(menu, 'Enter opens the menu').toBeVisible()
    await expect(menu.getByRole('menuitemradio', { checked: true }), 'the checked row follows the choice').toHaveText(/Deploy to staging/)
    await expect(items.nth(0), 'reopening focuses the first row').toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(items.nth(1), 'arrow keys work on a reopened menu').toBeFocused()
    if (escapeCloses(testInfo.project.name)) {
      await page.keyboard.press('Escape')
      await expect(menu, 'Escape closes').toHaveCount(0)
      await expect(arrow, 'focus returns to the chevron').toBeFocused()
    } else {
      await items.nth(1).click()
      await expect(menu).toHaveCount(0)
    }
    await expect(arrow).toHaveAttribute('aria-expanded', 'false')
  })

  for (const mode of MODES) {
    test(`menu rows lay out icon, title, caption and description (${mode})`, async ({ page }) => {
      await openApps(page, mode)
      await page.locator(`${byHook('qds-apps-split')} .q-btn-dropdown__arrow-container`).click()
      const rows = page.locator(`${byHook('qds-apps-split-menu')} .qds-menu-row`)
      await expect(rows).toHaveCount(5)
      const muted = await resolvedColor(page, '--qds-fg-muted')

      for (const row of (await rows.all()).slice(0, 4)) {
        const parts = await row.evaluate((element) => {
          const read = (selector: string) => {
            const node = element.querySelector(selector) as HTMLElement
            const r = node.getBoundingClientRect()
            const s = getComputedStyle(node)
            return {
              left: r.left, right: r.right, top: r.top, bottom: r.bottom, height: r.height,
              clipped: node.scrollWidth > node.clientWidth + 1 && s.textOverflow !== 'clip' && s.whiteSpace === 'nowrap',
              color: s.color,
              size: Number.parseFloat(s.fontSize),
              wraps: s.whiteSpace !== 'nowrap',
            }
          }
          return {
            row: element.getBoundingClientRect().height,
            icon: read('.qds-menu-row__icon'),
            title: read('.qds-menu-row__title'),
            caption: read('.qds-menu-row__caption'),
            description: read('.qds-menu-row__description'),
          }
        })
        const name = await row.locator('.qds-menu-row__title').innerText()
        expect.soft(parts.icon.right, `${name}: icon leads the text`).toBeLessThanOrEqual(parts.title.left + 0.5)
        expect.soft(parts.caption.top, `${name}: caption follows the title`).toBeGreaterThanOrEqual(parts.title.bottom - 1)
        expect.soft(parts.description.top, `${name}: description follows the caption`).toBeGreaterThanOrEqual(parts.caption.bottom - 1)
        for (const part of ['title', 'caption', 'description'] as const) {
          expect.soft(parts[part].clipped, `${name}: ${part} is not truncated`).toBe(false)
          expect.soft(parts[part].height, `${name}: ${part} renders`).toBeGreaterThan(0)
        }
        expect.soft(parts.row, `${name}: rich row grows past the 32px single-line row`).toBeGreaterThan(parts.title.height + parts.caption.height + parts.description.height)
        expect.soft(parts.caption.size, `${name}: caption is secondary type`).toBeLessThan(parts.title.size)
        expect.soft(distance(parts.caption.color, muted), `${name}: caption ${parts.caption.color} uses the muted foreground`).toBeLessThanOrEqual(2)
        expect.soft(distance(parts.description.color, muted), `${name}: description ${parts.description.color} uses the muted foreground`).toBeLessThanOrEqual(2)
        expect.soft(parts.description.wraps, `${name}: description wraps instead of clipping`).toBe(true)
        expect.soft(parts.icon.top, `${name}: multi-line row aligns the icon to the title line`).toBeLessThanOrEqual(parts.title.bottom)
      }
    })
  }

  test('dialog flow steps through and restores focus', async ({ page }, testInfo) => {
    await openApps(page)
    const trigger = page.locator(byHook('qds-apps-dialog-trigger'))
    await trigger.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Add service' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    await expect(dialog.getByLabel('Service name'), 'first field takes focus').toBeFocused()
    await page.keyboard.type('ledger-api')

    const stepper = dialog.locator(byHook('qds-apps-dialog-stepper'))
    const active = stepper.locator('.q-stepper__tab--active')
    const primary = dialog.locator('.q-card__actions .q-btn').last()
    const back = dialog.getByRole('button', { name: 'Back' })
    const focusInDialog = () => dialog.evaluate((element) => element.contains(document.activeElement) && document.activeElement !== element)
    await expect(active).toContainText('Source')
    await expect(back, 'Back stays rendered but disabled on the first step').toBeDisabled()

    await primary.focus()
    await page.keyboard.press('Enter')
    await expect(active).toContainText('Configure')
    await expect(stepper.locator('.q-stepper__tab--done')).toContainText('Source')
    await expect(primary, 'focus stays on the primary action').toBeFocused()
    await expect(primary).toHaveText('Continue')
    await page.keyboard.press('Enter')
    await expect(active).toContainText('Review')
    await expect(primary, 'the primary action becomes Create in place').toHaveText('Create')
    await expect(primary).toBeFocused()
    await expect(dialog.getByText('ledger-api in eu-west, autoscale on.')).toBeVisible()

    await page.keyboard.press('Shift+Tab')
    await expect(back).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(active, 'Back returns a step').toContainText('Configure')
    await expect(back, 'focus stays on Back').toBeFocused()
    await page.keyboard.press('Enter')
    await expect(active).toContainText('Source')
    await expect(back).toBeDisabled()
    await expect(primary, 'Back disables on the first step and hands focus to the primary action').toBeFocused()
    expect(await focusInDialog(), 'focus never leaves the dialog').toBe(true)

    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(primary).toHaveText('Create')
    if (escapeCloses(testInfo.project.name)) {
      await page.keyboard.press('Escape')
      await expect(dialog, 'Escape dismisses').toBeHidden()
      await expect(trigger, 'focus returns to the trigger').toBeFocused()
      await trigger.press('Enter')
      await expect(dialog).toBeVisible()
      await primary.focus()
      for (let step = 0; step < 2; step++) await page.keyboard.press('Enter')
      await expect(primary).toHaveText('Create')
    }
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(trigger, 'focus returns after completing').toBeFocused()
    await expect(page.locator(byHook('qds-apps-dialog-result'))).toHaveText(/created in eu-west\.$/)
  })
})
