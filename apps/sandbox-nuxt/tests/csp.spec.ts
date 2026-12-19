// Strict script CSP: Nuxt's scripts carry a nonce, the ODS bootstrap is allowed by its hash only.
import { expect, test } from '@playwright/test'
import { ODS } from '../playwright.config'
import { FIRST_FRAME, collect, seed } from './support'

const VIOLATIONS = () => {
  const w = window as any
  w.__violations = []
  document.addEventListener('securitypolicyviolation', (e) => {
    w.__violations.push({ directive: e.effectiveDirective, blocked: e.blockedURI, sample: e.sample })
  })
}

test('the bootstrap runs under script-src nonce + its hash + strict-dynamic, and the app hydrates', async ({ page }) => {
  await seed(page, ODS, { variant: 'zen', mode: 'dark' }, 'light')
  const messages = collect(page)
  await page.addInitScript(VIOLATIONS)
  await page.addInitScript(FIRST_FRAME)
  const res = await page.goto('/csp', { waitUntil: 'networkidle' })
  const csp = res!.headers()['content-security-policy']
  expect(csp).toMatch(/^script-src 'nonce-[^']+' 'sha256-[^']+' 'strict-dynamic';/)
  expect(await res!.text()).toMatch(/<script data-hid="ods-bootstrap">/)
  expect(await page.evaluate(() => (window as any).__first)).toMatchObject({ variant: 'zen', scheme: 'dark', dark: true })
  await expect(page.locator('[data-probe=csp]')).toHaveAttribute('data-scheme', 'dark')
  await page.click('#v-shadcn')
  await expect(page.locator('html')).toHaveAttribute('data-ods-variant', 'shadcn')
  expect(await page.evaluate(() => (window as any).__violations)).toEqual([])
  expect(messages).toEqual([])
})

test('negative control: with a wrong hash the bootstrap is blocked and first paint falls back', async ({ page }) => {
  await seed(page, ODS, { variant: 'zen', mode: 'dark' }, 'light')
  await page.addInitScript(VIOLATIONS)
  await page.addInitScript(FIRST_FRAME)
  await page.goto('/csp?wrong-hash', { waitUntil: 'networkidle' })
  const violations = await page.evaluate(() => (window as any).__violations)
  expect(violations).toEqual([expect.objectContaining({ directive: 'script-src-elem', blocked: 'inline' })])
  expect(await page.evaluate(() => (window as any).__first.variant)).toBeUndefined()
  // The Vue plugin still applies the stored choice once the app mounts.
  await expect(page.locator('html')).toHaveAttribute('data-ods-variant', 'zen')
})
