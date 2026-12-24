// Run by hand: node scripts/render-og.mjs [qds|ds] [output.png]. Needs Chrome, ImageMagick and network access (brand font).
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const [site = 'qds', output = fileURLToPath(new URL('../public/og.png', import.meta.url))] = process.argv.slice(2)
if (!['qds', 'ds'].includes(site)) throw new Error(`Unknown site: ${site}`)
const card = new URL('./og-card.html', import.meta.url)
card.searchParams.set('site', site)

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.goto(card.href)
  const missing = await page.evaluate(async () => {
    await document.fonts.ready
    const failed = [...document.fonts].filter(font => font.status === 'error').map(font => `${font.family} ${font.weight}`)
    const brand = [...document.fonts].filter(font => font.family === 'Osmova' && font.status === 'loaded')
    return brand.length === 2 ? failed : [...failed, 'Osmova']
  })
  if (missing.length) throw new Error(`Fonts not loaded: ${missing.join(', ')}`)
  await page.screenshot({ path: output })
} finally {
  await browser.close()
}
execFileSync('convert', [output, '-strip', '-define', 'png:compression-level=9', output])
console.log(output)
