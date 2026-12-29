// Cursors: a hand on every enabled action, in every variant. Disabled and read-only parts, Nuxt UI's own
// cursors, text fields and an app's `cursor-*` class keep theirs.
import { type Page, expect, test } from '@playwright/test'
import { ODS } from '../playwright.config'
import { VARIANTS, seed, settle } from './support'

const HAND = 'pointer'
const OFF = 'not-allowed'
const day = (id: string, n: number) => `${id} [data-slot=cellTrigger]:text-is("${n}")`

// [selector, expected cursor]
const AT_REST: Array<[string, string]> = [
  ['#c-button', HAND],
  ['#c-button [data-slot=label]', HAND],
  ['#c-button [data-slot=leadingIcon]', HAND],
  ['#c-button-disabled', OFF],
  ['#c-button-loading', OFF],
  ['#c-button-link', HAND],
  ['#c-button-link-disabled', OFF],
  ['#c-button-class', 'help'],
  ['#c-button-grab', 'grab'],
  ['#c-plain-aria', 'default'],
  ['#c-summary', HAND],
  ['#c-card', 'auto'],
  ['#c-card-button', HAND],
  ['#c-badge', 'auto'],
  ['#c-alert [data-slot=close]', HAND],
  ['#c-pagination [data-slot=item] >> nth=1', HAND],
  ['#c-pagination [data-slot=next]', HAND],
  ['#c-pagination [data-slot=prev]', OFF],

  ['#c-checkbox [role=checkbox]', HAND],
  ['#c-checkbox label', HAND],
  ['#c-checkbox [data-slot=description]', 'auto'],
  ['#c-checkbox-disabled [role=checkbox]', OFF],
  ['#c-checkbox-disabled label', OFF],
  ['#c-checkbox-card label', HAND],
  ['#c-checkbox-card [data-slot=label]', HAND],
  ['#c-checkbox-card-disabled label', OFF],
  ['#c-radio [role=radio] >> nth=0', HAND],
  ['#c-radio [role=radio] >> nth=1', OFF],
  ['#c-radio label >> nth=0', HAND],
  ['#c-radio label >> nth=1', OFF],
  ['#c-radio-card label >> nth=0', HAND],
  ['#c-radio-card label >> nth=1', OFF],
  ['#c-switch [role=switch]', HAND],
  ['#c-switch label', HAND],
  ['#c-switch-disabled [role=switch]', OFF],
  ['#c-switch-disabled label', OFF],
  ['#c-field label', 'default'],
  ['#c-toggle [data-slot=item] >> nth=0', HAND],
  ['#c-toggle [data-slot=item] >> nth=1', OFF],

  ['#c-tabs [role=tab] >> nth=0', HAND],
  ['#c-tabs [role=tab] >> nth=1', OFF],
  ['#c-accordion [data-slot=trigger] >> nth=0', HAND],
  ['#c-accordion [data-slot=trigger] >> nth=1', OFF],
  ['#c-stepper [data-slot=trigger] >> nth=1', HAND],
  // Nuxt UI's own cursor on a tool without content.
  ['#c-tool [data-slot=trigger]', 'default'],
  ['#c-navigation [data-slot=link]:has-text("Group")', HAND],
  ['#c-navigation [data-slot=link]:has-text("Action")', HAND],
  ['#c-navigation [data-slot=link]:has-text("Off")', OFF],
  ['#c-navigation-vertical [data-slot=link]:has-text("Group")', HAND],
  ['#c-navigation-vertical [data-slot=link]:has-text("Off")', OFF],
  ['#c-tree [role=treeitem]:has-text("Folder")', HAND],
  ['#c-tree [role=treeitem]:has-text("Off")', OFF],

  [day('#c-calendar', 14), HAND],
  [day('#c-calendar', 15), 'auto'],
  [day('#c-calendar', 16), 'auto'],
  ['#c-calendar [data-slot=header] button >> nth=0', HAND],
  [day('#c-calendar-readonly', 14), 'auto'],
  ['#c-calendar-readonly [data-slot=header] button >> nth=0', HAND],
  // Nuxt UI keeps the view switch of a disabled calendar working.
  ['#c-off [data-slot=heading] button', HAND],
  ['#c-slider [role=slider]', HAND],
  ['#c-slider-disabled [role=slider]', OFF],
  ['#c-rating [role=radio] >> nth=0', HAND],
  ['#c-rating-readonly [role=radio] >> nth=0', 'default'],
  ['#c-file [data-slot=base]', HAND],
  ['#c-file-static [data-slot=base]', 'auto'],
  ['#c-file-disabled [data-slot=base]', OFF],

  ['#c-input', 'text'],
  ['#c-input-disabled', OFF],
  ['#c-input-readonly', 'text'],
  ['#c-textarea', 'text'],
  ['#c-number input', 'text'],
  ['#c-number [data-slot=increment] button', HAND],
  ['#c-number [data-slot=decrement] button', OFF],
  ['#c-number-readonly [data-slot=increment] button', OFF],
  ['#c-tags input', 'text'],
  ['#c-tags [data-slot=itemDelete]', HAND],

  ['#c-select', HAND],
  ['#c-select-disabled', OFF],
  ['#c-select-menu', HAND],
  ['#c-input-menu input', 'text'],
  ['#c-input-menu button', HAND],
  ['#c-listbox [role=option] >> nth=0', HAND],
  ['#c-listbox [role=option] >> nth=1', OFF],
  ['#c-palette [role=option] >> nth=0', HAND],
  ['#c-palette [role=option] >> nth=1', OFF],
  ['#c-context', 'auto'],

  ['#c-table tbody tr', 'auto'],
  ['#c-table-select tbody tr', HAND],
  ['#c-sidebar [data-slot=rail]', 'w-resize'],
]

const POPUP = '[data-reka-popper-content-wrapper]'
const MENU: Array<[string, string]> = [
  [`${POPUP} [data-slot=label]:has-text("Title")`, 'auto'],
  [`${POPUP} [role=menuitem]:has-text("Plain")`, HAND],
  [`${POPUP} [role=menuitemcheckbox]`, HAND],
  [`${POPUP} [role=menuitem]:has-text("Link")`, HAND],
  [`${POPUP} [role=menuitem]:has-text("More")`, HAND],
  [`${POPUP} [role=menuitem]:has-text("Off")`, OFF],
]
const OPTIONS: Array<[string, string]> = [
  [`${POPUP} [role=option]:has-text("One")`, HAND],
  [`${POPUP} [role=option]:has-text("Two")`, OFF],
]
const POPUPS: Array<{ trigger: string, button?: 'right', expected: Array<[string, string]> }> = [
  { trigger: '#c-menu', expected: MENU },
  { trigger: '#c-context', button: 'right', expected: MENU },
  { trigger: '#c-select', expected: OPTIONS },
  { trigger: '#c-select-menu', expected: [...OPTIONS, [`${POPUP} input`, 'text']] },
  { trigger: '#c-input-menu button', expected: OPTIONS },
]

async function check(page: Page, variant: string, expected: Array<[string, string]>) {
  for (const [selector, cursor] of expected) {
    const got = await page.locator(selector).first().evaluate((el) => getComputedStyle(el).cursor)
    expect.soft(got, `${variant} ${selector}`).toBe(cursor)
  }
}

for (const variant of VARIANTS) {
  test(`${variant}: a hand on every enabled action, and only there`, async ({ page }) => {
    await seed(page, ODS, { variant, mode: 'light' })
    await page.goto('/cursor', { waitUntil: 'networkidle' })
    expect(await page.evaluate(() => document.documentElement.dataset.odsVariant)).toBe(variant)
    await check(page, variant, AT_REST)
    const hands = await page.locator('#c-off').evaluate((root) => [...root.querySelectorAll('*:not([data-slot=heading] *)')]
      .filter((el) => getComputedStyle(el).cursor === 'pointer').map((el) => el.outerHTML.slice(0, 160)))
    expect.soft(hands, `${variant} disabled controls`).toEqual([])
    const group = page.locator('#c-group-off')
    await expect(group.locator('tr[tabindex="0"]').first()).toBeVisible()
    expect.soft(await group.evaluate((root) => [...root.querySelectorAll('*')].filter((el) => getComputedStyle(el).cursor === 'pointer').map((el) => el.outerHTML.slice(0, 160))), `${variant} group with aria-disabled`).toEqual([])
    for (const { trigger, button, expected } of POPUPS) {
      await page.locator(trigger).first().click({ button: button ?? 'left' })
      await expect(page.locator(POPUP)).toBeVisible()
      await settle(page)
      await check(page, variant, expected)
      await page.keyboard.press('Escape')
      await expect(page.locator(POPUP)).toHaveCount(0)
    }
  })
}

test('a cursor set by the app wins: in its base layer, by class, or without a layer', async ({ page }) => {
  await seed(page, ODS, { variant: 'zen', mode: 'light' })
  await page.goto('/cursor', { waitUntil: 'networkidle' })
  const cursor = () => page.locator('#c-button').evaluate((el) => getComputedStyle(el).cursor)
  expect(await cursor()).toBe('pointer')
  await page.addStyleTag({ content: '@layer base { button { cursor: default } }' })
  expect(await cursor()).toBe('default')
  await page.addStyleTag({ content: 'button { cursor: crosshair }' })
  expect(await cursor()).toBe('crosshair')
})
