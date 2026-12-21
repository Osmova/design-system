import type { Page } from '@playwright/test'

/** The fixture's own storage key (app/ods.config.ts). */
export const KEY = 'consumer-zen.theme'

/** Stores a preference on the origin (or none) under `key`, then the next goto starts from it. */
export async function seed(page: Page, record: object | null, os: 'light' | 'dark', key = KEY) {
  await page.emulateMedia({ colorScheme: os })
  await page.goto('/blank.html')
  await page.evaluate(([value, key]) => {
    localStorage.clear()
    if (value) localStorage.setItem(key, JSON.stringify(value))
  }, [record, key] as const)
}

/** Every console warning or error, any hydration message, and page errors. */
export function collect(page: Page) {
  const messages: string[] = []
  page.on('console', (m) => { if (['warning', 'error'].includes(m.type()) || /hydrat/i.test(m.text())) messages.push(`${m.type()}: ${m.text()}`) })
  page.on('pageerror', (e) => messages.push(`pageerror: ${e.message}`))
  return messages
}

// Runs before any page script: the <html> markers and bridged values of the first frame.
export const FIRST_FRAME = () => {
  requestAnimationFrame(() => {
    const html = document.documentElement
    const cs = getComputedStyle(html)
    ;(window as any).__first = {
      variant: html.dataset.odsVariant, scheme: html.dataset.odsScheme, dark: html.classList.contains('dark'),
      colorScheme: cs.colorScheme, uiBg: cs.getPropertyValue('--ui-bg').trim(), surface: cs.getPropertyValue('--ods-surface-0').trim(),
    }
  })
}

/** Installs `window.ods`: resolve a CSS colour/length expression on a probe, compare colours as sRGB. */
export async function installHelpers(page: Page) {
  await page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const probe = document.createElement('i')
    probe.style.cssText = 'position:absolute;visibility:hidden'
    document.body.append(probe)
    const rgba = (color: string) => {
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = '#000'
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 1, 1)
      return [...ctx.getImageData(0, 0, 1, 1).data]
    }
    const resolve = (expr: string) => {
      probe.style.color = ''
      probe.style.color = expr
      return getComputedStyle(probe).color
    }
    const same = (a: string, b: string) => rgba(a).every((v, i) => Math.abs(v - rgba(b)[i]) <= 1)
    const length = (expr: string) => {
      probe.style.width = ''
      probe.style.width = expr
      return parseFloat(getComputedStyle(probe).width)
    }
    Object.assign(window, { ods: { rgba, resolve, same, length } })
  })
}

/** Waits until no CSS transition runs (Nuxt UI parts use `transition-colors`). */
export async function settle(page: Page) {
  await page.waitForFunction(() => document.getAnimations().every((a) => !(a instanceof CSSTransition) || a.playState !== 'running'))
}
