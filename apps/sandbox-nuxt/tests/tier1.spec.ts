// Theme-level smoke of the Tier 1 components on every variant and scheme, overlays opened for real.
import { expect, test } from '@playwright/test'
import { ODS } from '../playwright.config'
import { SCHEMES, VARIANTS, collect, evidence, installHelpers, seed, settle, switchTo } from './support'
import { SKINS } from '../app/skins/merged'

// A skinned variant paints its menu from the skin's menu token, not from the bridge's --ui-bg.
const SKINNED: readonly string[] = SKINS.map((s) => s.variant)

const TIER1 = ['button', 'spinner', 'field', 'choice', 'card', 'badge', 'separator', 'alert', 'progress', 'overlay', 'tabs']
const PARTS = ['#input', '#textarea', '#select', '#checkbox', '#radio', '#switch', '#card', '#avatar', '#separator', '#alert', '#progress', '#tabs']

test('every Tier 1 component renders on 8 variants x 2 schemes; overlays paint from the bridge', async ({ page }) => {
  await seed(page, ODS, null)
  const messages = collect(page)
  await page.goto('/', { waitUntil: 'networkidle' })
  await installHelpers(page)
  for (const variant of VARIANTS) {
    for (const scheme of SCHEMES) {
      const state = `${variant}/${scheme}`
      await switchTo(page, variant, scheme)
      for (const name of TIER1) await expect(page.locator(`[data-tier1=${name}]`), `${state} ${name}`).toBeVisible()
      for (const part of PARTS) await expect(page.locator(part).first(), `${state} ${part}`).toBeVisible()
      await expect(page.locator('#btn-loading svg, #btn-loading [class*=animate-spin]').first()).toBeVisible()

      await page.hover('#tooltip-trigger')
      const tooltip = page.locator('[data-slot=content]', { hasText: 'Tooltip text' })
      await expect(tooltip).toBeVisible()
      await page.mouse.move(0, 0)

      await page.click('#menu-trigger')
      const menu = page.locator('[role=menu]')
      await expect(menu).toBeVisible()
      await settle(page)
      // Zen in dark: a popup lighter than the card under it.
      const menuBg = variant === 'zen' ? 'var(--ods-surface-transient)'
        : SKINNED.includes(variant) ? 'var(--ods-menu-bg)' : 'var(--ui-bg)'
      expect(await menu.evaluate((el, bg) => (window as any).ods.same(getComputedStyle(el).backgroundColor, (window as any).ods.resolve(bg)), menuBg), `${state} menu bg`).toBe(true)
      await page.keyboard.press('Escape')
      await expect(menu).toBeHidden()

      await page.click('#modal-trigger')
      const dialog = page.locator('[role=dialog]')
      await expect(dialog).toBeVisible()
      await settle(page)
      const paint = await dialog.evaluate((el, bg) => {
        const { ods } = window as any
        const cs = getComputedStyle(el)
        return { bg: ods.same(cs.backgroundColor, ods.resolve(bg)), text: ods.same(cs.color, ods.resolve('var(--ui-text)')), html: document.documentElement.dataset.odsVariant }
        // A floating pane of zen has the fill of its menus.
      }, variant === 'zen' ? 'var(--ods-surface-transient)' : 'var(--ui-bg)')
      expect(paint, `${state} dialog`).toEqual({ bg: true, text: true, html: variant })
      evidence(`tier1-${variant}-${scheme}.png`, await page.screenshot({ fullPage: true }))
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
  }
  expect(messages).toEqual([])
})

test('USelect renders the trigger and listbox slots the Tier 1 field shell targets', async ({ page }) => {
  await seed(page, ODS, { variant: 'default', mode: 'light' })
  await page.goto('/', { waitUntil: 'networkidle' })
  const trigger = await page.$$eval('#select, #select [data-slot]', (els) => els.map((el) => el.getAttribute('data-slot')))
  expect(trigger).toEqual(expect.arrayContaining(['base', 'value', 'trailing', 'trailingIcon']))
  await page.click('#select')
  const listbox = page.locator('[role=listbox]')
  await expect(listbox).toBeVisible()
  const open = await page.$$eval('[data-slot=content], [data-slot=content] [data-slot]', (els) => [...new Set(els.map((el) => el.getAttribute('data-slot')))])
  expect(open).toEqual(expect.arrayContaining(['content', 'viewport', 'group', 'item', 'itemLabel', 'itemTrailing', 'itemTrailingIcon']))
  evidence('select-slots.json', JSON.stringify({ trigger, open }, null, 2))
})
