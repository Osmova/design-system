import { expect, type Locator, type Page } from '@playwright/test'
import { applyTheme, expectGalleryPage, type Mode, type Variant } from './helpers'

export const MODES: Mode[] = ['light', 'dark']
export const byHook = (hook: string) => `[data-test="${hook}"]`

type Rgba = [number, number, number, number]

export function parseColor(value: string): Rgba {
  const alpha = (raw: string | undefined, percent: string | undefined) => (raw === undefined ? 1 : Number(raw) / (percent ? 100 : 1))
  const srgb = value.match(/^color\(srgb\s+([-\d.e]+)\s+([-\d.e]+)\s+([-\d.e]+)(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/)
  if (srgb) return [Number(srgb[1]) * 255, Number(srgb[2]) * 255, Number(srgb[3]) * 255, alpha(srgb[4], srgb[5])]
  const rgb = value.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/)
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), alpha(rgb[4], rgb[5])]
  throw new Error(`Unsupported colour serialisation: ${value}`)
}

export function distance(a: string, b: string): number {
  const [x, y] = [parseColor(a), parseColor(b)]
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

export const isTransparent = (value: string) => parseColor(value)[3] === 0

export function contrast(foreground: string, background: string): number {
  const luminance = (color: string) => {
    const [r, g, b] = parseColor(color).slice(0, 3).map((channel) => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [light, dark] = [luminance(foreground), luminance(background)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

export async function settle(page: Page) {
  await page.evaluate(async () => {
    await Promise.all(
      document
        .getAnimations()
        .filter((animation) => Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)))
        .map((animation) => animation.finished.catch(() => undefined)),
    )
  })
}

export async function openApps(page: Page, mode: Mode = 'light', variant: Variant = 'win') {
  await page.goto('./#apps')
  await applyTheme(page, mode, variant)
  await expectGalleryPage(page, 'Apps')
  await settle(page)
}

export const box = async (locator: Locator) => {
  const rect = await locator.boundingBox()
  expect(rect, 'element has a layout box').not.toBeNull()
  return rect!
}

export const style = (locator: Locator, property: string, pseudo?: string) =>
  locator.evaluate((element, args) => getComputedStyle(element, args.pseudo).getPropertyValue(args.property).trim(), { property, pseudo })

export const focusedText = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null
    return element?.innerText.trim().split('\n')[0] || element?.getAttribute('aria-label') || ''
  })

// Narrow screens open the navigation as the compact rail.
export async function expandNav(page: Page) {
  const toggle = page.locator(byHook('qds-apps-nav-toggle'))
  if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
}

// Quasar binds Escape to popups on desktop platforms only.
export const escapeCloses = (projectName: string) => projectName === 'desktop'
