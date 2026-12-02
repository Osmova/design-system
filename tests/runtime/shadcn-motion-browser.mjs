// Run under flock /tmp/qds-playwright.lock after pnpm build.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { chromium, root } from './browser-fixture.mjs'

const quasar = readFileSync(createRequire(import.meta.url).resolve('quasar/dist/quasar.prod.css'), 'utf8')
const markup = `<body class="qds-ui qds-variant-shadcn qds-theme-light body--light">
  <div id="enter" class="q-dialog__inner q-transition--scale-enter-active"><div class="q-card"></div></div>
  <div id="leave" class="q-dialog__inner q-transition--scale-leave-active"><div class="q-card"></div></div>
  <div class="q-expansion-item"><i id="chevron" class="q-expansion-item__toggle-icon"></i></div>
</body>`
const read = (page) => page.evaluate(() => {
  const motion = (el) => { const s = getComputedStyle(el); return [[...new Set(s.transitionDuration.split(', '))].join(), s.transitionTimingFunction] }
  return {
    enter: motion(document.querySelector('#enter')),
    enterCard: motion(document.querySelector('#enter > .q-card')),
    leave: motion(document.querySelector('#leave')),
    leaveCard: motion(document.querySelector('#leave > .q-card')),
    chevron: motion(document.querySelector('#chevron')),
  }
})

const browser = await chromium.launch()
try {
  for (const layered of [false, true]) {
    const css = readFileSync(new URL(`dist/css/${layered ? 'layered/' : ''}variants/shadcn.css`, root), 'utf8')
    for (const reducedMotion of ['no-preference', 'reduce']) {
      // Reduced motion runs without Quasar's CSS, which has its own near-zero reduced-motion rule, so only QDS rules are pinned (the shadcn rules give 0s; the base clamp gives 0.01ms).
      const native = reducedMotion === 'reduce' ? '' : quasar
      const sheet = layered ? `@layer qds-important, quasar, qds;@layer quasar{${native}}${css}` : `${native}${css}`
      const page = await browser.newPage({ reducedMotion })
      await page.setContent(`<style>${sheet}</style>${markup}`)
      const got = await read(page)
      const tag = `${layered ? 'layered' : 'unlayered'}/${reducedMotion}`
      if (reducedMotion === 'reduce') {
        for (const [name, [duration]] of Object.entries(got)) assert.ok(parseFloat(duration) <= 0.00001, `${tag}: ${name} still animates (${duration})`)
      } else {
        for (const name of ['enter', 'enterCard', 'leave', 'leaveCard']) assert.equal(got[name][0], '0.2s', `${tag}: dialog ${name} duration`)
        assert.deepEqual(got.chevron, ['0.2s', 'cubic-bezier(0.4, 0, 0.2, 1)'], `${tag}: chevron`)
      }
      await page.close()
    }
  }
  console.log('shadcn motion: dialog enter/leave and expansion chevron at 200ms, none under reduced motion, both deliveries')
} finally {
  await browser.close()
}
