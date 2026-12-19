// ODS-owned colour mode in Nuxt: first paint from the stored preference, zero hydration warnings,
// Nuxt UI's injected colour styles (SSR and the temporary client one) never win over the bridge.
import { expect, test } from '@playwright/test'
import { ODS } from '../playwright.config'
import { collect, seed } from './support'

const CASES = [
  { name: 'stored shadcn dark on a light OS', record: { variant: 'shadcn', mode: 'dark' }, os: 'light', variant: 'shadcn', scheme: 'dark' },
  { name: 'explicit light on a dark OS', record: { variant: 'zen', mode: 'light' }, os: 'dark', variant: 'zen', scheme: 'light' },
  { name: 'saved palette and accent, dark', record: { variant: 'shadcn', mode: 'dark', shadcnBaseColor: 'slate', shadcnAccent: 'blue' }, os: 'light', variant: 'shadcn', scheme: 'dark', palette: 'slate' },
  { name: 'system mode follows a dark OS', record: { variant: 'glass' }, os: 'dark', variant: 'glass', scheme: 'dark' },
  { name: 'no record: defaults on a light OS', record: null, os: 'light', variant: 'default', scheme: 'light' },
] as const

// Runs before any page script: what the first frame shows, and every injected Nuxt UI colour style.
const FIRST_FRAME = () => {
  const w = window as any
  w.__colorsStyles = []
  new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) {
      if (n instanceof HTMLStyleElement && n.hasAttribute('data-nuxt-ui-colors')) {
        const probe = document.createElement('i')
        probe.style.color = 'var(--ui-primary)'
        document.body?.append(probe)
        const odsProbe = document.createElement('i')
        odsProbe.style.color = 'var(--ods-fg-primary)'
        document.body?.append(odsProbe)
        w.__colorsStyles.push({ ui: getComputedStyle(probe).color, ods: getComputedStyle(odsProbe).color, last: n === document.head.lastElementChild })
        probe.remove()
        odsProbe.remove()
      }
    }
  }).observe(document, { childList: true, subtree: true })
  requestAnimationFrame(() => {
    const html = document.documentElement
    const cs = getComputedStyle(html)
    w.__first = {
      variant: html.dataset.odsVariant, scheme: html.dataset.odsScheme, palette: html.dataset.odsShadcnBaseColor ?? null,
      dark: html.classList.contains('dark'), colorScheme: cs.colorScheme,
      uiBg: cs.getPropertyValue('--ui-bg').trim(), surface: cs.getPropertyValue('--ods-surface-0').trim(),
      uiPrimary: cs.getPropertyValue('--ui-primary').trim(), fgPrimary: cs.getPropertyValue('--ods-fg-primary').trim(),
      body: document.body ? getComputedStyle(document.body).backgroundColor : null,
    }
  })
}

for (const c of CASES) {
  for (const path of ['/', '/suspense', '/skin']) {
    test(`${c.name}: ${path} paints the stored theme first and hydrates without a warning`, async ({ page }) => {
      await seed(page, ODS, c.record, c.os)
      const messages = collect(page)
      await page.addInitScript(FIRST_FRAME)
      const res = await page.goto(path, { waitUntil: 'networkidle' })
      const html = await res!.text()
      expect(html).toContain('id="nuxt-ui-colors"')
      expect(html.indexOf('data-hid="ods-bootstrap"')).toBeLessThan(html.indexOf('<link rel="stylesheet"'))
      const first = await page.evaluate(() => (window as any).__first)
      expect(first).toMatchObject({ variant: c.variant, scheme: c.scheme, dark: c.scheme === 'dark', colorScheme: c.scheme })
      if ('palette' in c) expect(first.palette).toBe(c.palette)
      expect(first.uiBg).toBe(first.surface)
      expect(first.uiPrimary).toBe(first.fgPrimary)
      // The nested async boundary resolves after 400 ms; its switch to the stored theme follows its mount.
      if (path === '/suspense') await page.locator('[data-probe="nested-child"]').waitFor()
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)))
      const probes = await page.$$eval('[data-probe], #state', (els) => els.map((el) => ({
        name: el.getAttribute('data-probe') ?? el.id, variant: el.getAttribute('data-variant'), scheme: el.getAttribute('data-scheme'), text: el.textContent,
      })))
      expect(probes.length).toBeGreaterThanOrEqual(path === '/suspense' ? 4 : 1)
      for (const p of probes) {
        expect(p, p.name).toMatchObject({ variant: c.variant, scheme: c.scheme })
        expect(p.text, p.name).toContain(`${c.variant}/${c.scheme}`)
      }
      if (path === '/suspense') {
        expect(await page.$$eval('[data-async]', (els) => els.map((el) => el.className))).toEqual(Array(2).fill(c.scheme === 'dark' ? 'is-dark' : 'is-light'))
      }
      expect(messages).toEqual([])
    })
  }
}

test('a client-only route: first paint from the bootstrap; the temporary Nuxt UI colour style never wins', async ({ page }) => {
  await seed(page, ODS, { variant: 'term', mode: 'dark' }, 'light')
  const messages = collect(page)
  await page.addInitScript(FIRST_FRAME)
  const res = await page.goto('/spa', { waitUntil: 'networkidle' })
  expect(await res!.text()).not.toContain('id="nuxt-ui-colors"')
  const first = await page.evaluate(() => (window as any).__first)
  expect(first).toMatchObject({ variant: 'term', scheme: 'dark', dark: true, colorScheme: 'dark' })
  expect(first.uiBg).toBe(first.surface)
  const styles = await page.evaluate(() => (window as any).__colorsStyles)
  expect(styles.length, 'Nuxt UI appended its temporary client style').toBeGreaterThanOrEqual(1)
  for (const s of styles) {
    expect(s.last, 'appended at the end of <head>').toBe(true)
    expect(s.ui).toBe(s.ods)
  }
  await expect(page.locator('[data-probe=spa]')).toHaveAttribute('data-variant', 'term')
  await expect(page.locator('[data-probe=spa]')).toHaveAttribute('data-scheme', 'dark')
  expect(messages).toEqual([])
})
