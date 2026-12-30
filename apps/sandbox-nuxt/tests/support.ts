import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { Locator, Page } from '@playwright/test'

export const VARIANTS = ['default', 'win', 'ink', 'one', 'term', 'shadcn', 'zen', 'glass'] as const
export const SCHEMES = ['light', 'dark'] as const
export const ROLES = ['primary', 'secondary', 'success', 'info', 'warning', 'error'] as const

const require = createRequire(import.meta.url)
export const read = (specifier: string) => readFileSync(require.resolve(specifier), 'utf8')

/** Writes a report or screenshot for review (`ODS_EVIDENCE` dir, else test-results/evidence). */
export function evidence(name: string, body: string | Buffer) {
  const dir = process.env.ODS_EVIDENCE ?? 'test-results/evidence'
  mkdirSync(dirname(join(dir, name)), { recursive: true })
  writeFileSync(join(dir, name), body)
}

/** `[--ui-x, css expression]` pairs of the packed bridge's main rule. */
export function bridgePairs(): Array<[string, string]> {
  const css = read('@osmova/design-system/nuxt-ui/theme.css')
  const body = css.slice(css.indexOf('html[data-ods-variant] {'), css.indexOf('}'))
  return [...body.matchAll(/(--ui-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
}

/** Stores a preference on the origin, then the next goto starts from it. */
export async function seed(page: Page, origin: string, record: object | null, os: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: os })
  await page.goto(`${origin}/blank.html`)
  await page.evaluate((value) => {
    localStorage.clear()
    if (value) localStorage.setItem('ods.theme', JSON.stringify(value))
  }, record)
}

const LATE_PAYLOAD: Record<string, RegExp> = {
  firefox: /\/_payload\.json\b\S* preloaded with link preload was not used/,
  webkit: /\/_payload\.json\b\S* was preloaded using link preload but not used/,
}

/** Every console message and page error, for the zero-warning gates. */
export function collect(page: Page) {
  const messages: string[] = []
  const late = LATE_PAYLOAD[page.context().browser()?.browserType().name() ?? '']
  page.on('console', (m) => {
    // Firefox and WebKit warn about the page's payload, which Nuxt preloads and reads later; any other preload counts.
    if (late && m.type() === 'warning' && late.test(m.text())) return
    if (['warning', 'error'].includes(m.type()) || /hydrat/i.test(m.text())) messages.push(`${m.type()}: ${m.text()}`)
  })
  page.on('pageerror', (e) => messages.push(`pageerror: ${e.message}`))
  return messages
}

/** Installs colour helpers on `window.ods` (canvas-resolved sRGB, WCAG contrast). */
export async function installHelpers(page: Page) {
  await page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const probe = document.createElement('i')
    // Forced colours would replace the probe's colour with the system one.
    probe.style.cssText = 'position:absolute;visibility:hidden;forced-color-adjust:none'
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
    const lum = ([r, g, b]: number[]) => {
      const c = [r, g, b].map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    }
    const over = (fg: number[], bg: number[]) => fg.slice(0, 3).map((v, i) => Math.round(v * (fg[3] / 255) + bg[i] * (1 - fg[3] / 255)))
    const contrast = (fg: string, bg: string) => {
      const b = rgba(resolve(bg))
      const f = over(rgba(resolve(fg)), b)
      const [hi, lo] = [lum(f), lum(b)].sort((x, y) => y - x)
      return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
    }
    const same = (a: string, b: string) => rgba(a).every((v, i) => Math.abs(v - rgba(b)[i]) <= 1)
    const length = (expr: string) => {
      probe.style.width = ''
      probe.style.width = expr
      return parseFloat(getComputedStyle(probe).width)
    }
    Object.assign(window, { ods: { rgba, resolve, contrast, same, length } })
  })
}

/** Waits until no CSS transition or finite animation runs (transitions, overlay enter animations). */
export async function settle(page: Page) {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'
    || (a instanceof CSSAnimation && a.effect?.getComputedTiming().iterations === Infinity)))
}

/** Clicks the switcher like a user; resolves once the runtime has written both markers. */
export async function switchTo(page: Page, variant: string, scheme: 'light' | 'dark') {
  await page.click(`#v-${variant}`)
  await page.click(`#m-${scheme}`)
  await page.waitForFunction(([v, s]) => {
    const html = document.documentElement
    return html.dataset.odsVariant === v && html.dataset.odsScheme === s && document.querySelector('#state')?.textContent === `${v}/${s}`
  }, [variant, scheme])
  await settle(page)
}

// Paint and box properties compared between renderings; font family and text-driven widths excluded.
export const COMPARED = [
  'color', 'background-color', 'background-image', 'border-top-color', 'border-top-width', 'border-top-style',
  'border-bottom-color', 'border-left-color', 'border-right-color', 'border-radius', 'border-top-left-radius',
  'box-shadow', 'outline-color', 'outline-width', 'outline-style', 'outline-offset', 'opacity', 'padding-top', 'padding-right',
  'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom', 'gap', 'font-size', 'font-weight',
  'line-height', 'letter-spacing', 'text-transform', 'height', 'display', 'color-scheme', 'fill', 'stroke',
]

/** Computed `COMPARED` values of every element under `root`, keyed by tag and index path. */
export async function snapshot(page: Page, root: string) {
  await settle(page)
  return page.evaluate(([selector, props]) => {
    const out: Record<string, Record<string, string>> = {}
    const walk = (el: Element, path: string) => {
      const cs = getComputedStyle(el)
      out[path] = Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)]))
      ;[...el.children].forEach((child, i) => walk(child, `${path}>${child.tagName.toLowerCase()}:${i}`))
    }
    walk(document.querySelector(selector)!, selector)
    return out
  }, [root, COMPARED] as const)
}

// Tailwind reserves zero-sized shadow layers for rings and elevation; compare every layer that paints.
export const paintedShadow = (value: string) => value.split(/, (?=[a-z]+\()/).filter((layer) => !/ 0px 0px 0px 0px( inset)?$/.test(layer)).join(', ') || 'none'

export function diff(a: Record<string, Record<string, string>>, b: Record<string, Record<string, string>>) {
  const out: string[] = []
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!a[key] || !b[key]) { out.push(`${key}: only in one rendering`); continue }
    for (const [prop, value] of Object.entries(a[key])) {
      const other = b[key][prop]
      if (value === other || (prop === 'box-shadow' && other && paintedShadow(value) === paintedShadow(other))) continue
      out.push(`${key} ${prop}: ${value} != ${other}`)
    }
  }
  return out
}

// Runs before any page script: what the first frame shows, and every injected Nuxt UI colour style.
export const FIRST_FRAME = () => {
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

/** The control with the margin its drawn line overflows into. */
export const crop = async (page: Page, target: Locator) => {
  await target.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const box = (await target.boundingBox())!
  return page.screenshot({ caret: 'hide', scale: 'css', clip: { x: Math.floor(box.x) - 2, y: Math.floor(box.y) - 2, width: Math.ceil(box.width) + 4, height: Math.ceil(box.height) + 12 } })
}
/**
 * Thickness, in CSS pixels over the control's whole width, of what changed by 3:1 or more between two crops,
 * or of what has `colour` in both. `band` keeps only what is that near the control's edge or just outside, where a line is drawn:
 * a change of its text or icon does not count.
 */
export const grown = (target: Locator, before: Buffer, after: Buffer, { band = Infinity, colour = '' } = {}) => target.evaluate(async (el, [before, after, band, colour]) => {
  const shots = [before, after]
  let width = 0
  let height = 0
  const [a, b] = await Promise.all(shots.map(async (b64) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' }))
    const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    ctx.drawImage(image, 0, 0)
    ;[width, height] = [image.width, image.height]
    return ctx.getImageData(0, 0, image.width, image.height).data
  }))
  const { contrast, rgba } = (window as any).ods
  const want = colour && rgba(colour)
  const ground = rgba(getComputedStyle(document.body).backgroundColor)
  let count = 0
  for (let i = 0; i < a.length; i += 4) {
    // `crop` adds 2px on three sides and 10px under the control.
    const [x, y] = [i / 4 % width - 2, Math.floor(i / 4 / width) - 2]
    const inside = Math.min(x, width - 5 - x, y, height - 13 - y)
    if (band !== Infinity && (inside < -7 || inside >= band)) continue
    if (want) {
      // Smoothed pixels of a thin line lie between the page and its colour: each counts for its share of the way.
      const way = [0, 1, 2].map((c) => want[c] - ground[c])
      const share = [0, 1, 2].reduce((sum, c) => sum + (b[i + c] - ground[c]) * way[c], 0) / way.reduce((sum, v) => sum + v * v, 0)
      if (share > 0.2 && share < 1.2 && way.every((v, c) => Math.abs(ground[c] + v * share - b[i + c]) <= 24)) count += share
      continue
    }
    if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2]) continue
    if (contrast(`rgb(${a[i]} ${a[i + 1]} ${a[i + 2]})`, `rgb(${b[i]} ${b[i + 1]} ${b[i + 2]})`) >= 3) count++
  }
  return count / el.getBoundingClientRect().width
}, [before.toString('base64'), after.toString('base64'), band, colour] as const)
