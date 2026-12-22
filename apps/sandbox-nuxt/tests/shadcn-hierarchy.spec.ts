// shadcn role hierarchy through the skin (lane NX-shadcn): the primary fill is the strong colour, the
// secondary fill is the muted surface with its own foreground, and the accent is the hover surface.
// The theme level gives primary and secondary one ink, so each case must differ from the control build
// (no skin) unless it is marked as equal there. Neutral and Zinc with the blue accent, light and dark.
import { type Page, expect, test } from '@playwright/test'
import { CONTROL, ODS } from '../playwright.config'
import { evidence, installHelpers, seed, settle } from './support'

const PALETTES = [
  { shadcnBaseColor: 'neutral', shadcnAccent: 'none' },
  { shadcnBaseColor: 'zinc', shadcnAccent: 'blue' },
] as const

interface Case { id: string, target: string, hover?: boolean, expect: Record<string, string>, equalAtThemeLevel?: string[] }

const CASES: Case[] = [
  { id: 'button-primary', target: '#btn-primary', expect: { 'background-color': 'var(--ods-shadcn-primary)', 'color': 'var(--ods-shadcn-primary-foreground)' }, equalAtThemeLevel: ['neutral'] },
  { id: 'button-secondary', target: '#btn-secondary', expect: { 'background-color': 'var(--ods-shadcn-secondary)', 'color': 'var(--ods-shadcn-secondary-foreground)' } },
  { id: 'badge-primary', target: '#badge-primary', expect: { 'background-color': 'var(--ods-shadcn-primary)', 'color': 'var(--ods-shadcn-primary-foreground)' }, equalAtThemeLevel: ['neutral'] },
  { id: 'badge-secondary', target: '#badge-secondary', expect: { 'background-color': 'var(--ods-shadcn-secondary)', 'color': 'var(--ods-shadcn-secondary-foreground)' } },
  // Nuxt UI has no accent colour: the shadcn accent is the hover surface of ghost and neutral buttons.
  { id: 'button-ghost-hover', target: '#btn-ghost', hover: true, expect: { 'background-color': 'var(--ods-shadcn-accent)' } },
  { id: 'button-neutral-hover', target: '#btn-neutral', hover: true, expect: { 'background-color': 'var(--ods-shadcn-accent)' } },
  { id: 'button-outline', target: '#btn-outline', expect: { 'color': 'var(--ods-fg-primary)', 'background-color': 'var(--ods-control-fill-default)' } },
]

async function open(page: Page, origin: string, record: object) {
  await seed(page, origin, record)
  await page.goto(`${origin}/`, { waitUntil: 'networkidle' })
  await installHelpers(page)
}

/** Failures of `expect` on the target, resolved in the same document, plus its text/fill contrast. */
async function check(page: Page, c: Case) {
  await page.mouse.move(0, 0)
  const target = page.locator(c.target).first()
  if (c.hover) await target.hover()
  await settle(page)
  if (c.hover) expect(await target.evaluate((el) => el.matches(':hover')), `${c.id} hovered`).toBe(true)
  return target.evaluate((el, want) => {
    const { ods } = window as any
    const cs = getComputedStyle(el)
    const failures = Object.entries(want).filter(([p, expr]) => !ods.same(cs.getPropertyValue(p), ods.resolve(expr)))
      .map(([p, expr]) => `${p}: ${cs.getPropertyValue(p)} != ${ods.resolve(expr)} (${expr})`)
    return { failures, bg: cs.backgroundColor, color: cs.color, contrast: ods.contrast(cs.color, cs.backgroundColor) }
  }, c.expect)
}

for (const palette of PALETTES) {
  for (const mode of ['light', 'dark'] as const) {
    test(`shadcn ${palette.shadcnBaseColor}/${palette.shadcnAccent} ${mode}: primary, secondary and accent hierarchy`, async ({ browser }) => {
      const [skin, control] = await Promise.all([browser.newPage(), browser.newPage()])
      const record = { variant: 'shadcn', mode, ...palette }
      await Promise.all([open(skin, ODS, record), open(control, CONTROL, record)])
      for (const page of [skin, control]) {
        const html = await page.evaluate(() => ({ ...document.documentElement.dataset }))
        expect(html.odsVariant).toBe('shadcn')
        expect(html.odsScheme).toBe(mode)
        // Neutral is the default palette and writes no marker; an accent of none writes none either.
        expect(html.odsShadcnBaseColor ?? 'neutral').toBe(palette.shadcnBaseColor)
        expect(html.odsShadcnAccent ?? 'none').toBe(palette.shadcnAccent)
      }
      const rows = []
      for (const c of CASES) {
        const got = await check(skin, c)
        const theme = await check(control, c)
        const equal = c.equalAtThemeLevel?.includes(palette.shadcnBaseColor) ?? false
        rows.push({ id: c.id, expect: c.expect, skin: got, control: theme, equalAtThemeLevel: equal })
        expect(got.failures, `${c.id} (skin)`).toEqual([])
        if (equal) expect(theme.failures, `${c.id} is marked equal at theme level`).toEqual([])
        else expect(theme.failures.length, `${c.id} must differ at theme level (control build)`).toBeGreaterThan(0)
        if (!c.hover && c.expect.color) expect(got.contrast, `${c.id} contrast`).toBeGreaterThanOrEqual(4.5)
      }
      evidence(`shadcn-hierarchy/${palette.shadcnBaseColor}-${palette.shadcnAccent}-${mode}.json`, JSON.stringify(rows, null, 2))
      await Promise.all([skin.close(), control.close()])
    })
  }
}
