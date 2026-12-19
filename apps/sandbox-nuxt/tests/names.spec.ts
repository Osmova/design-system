// Static: no ODS Tailwind theme name or custom variant collides with Nuxt UI's generated theme.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { read } from './support'

const names = (css: string) => new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
const variants = (css: string) => new Set([...css.matchAll(/@custom-variant\s+([\w-]+)/g)].map((m) => m[1]))

test('ODS theme names and variants do not collide with the Nuxt UI theme of the pinned version', () => {
  const ods = read('@osmova/design-system/tailwind')
  const nuxt = `${readFileSync('.nuxt/ui.css', 'utf8')}\n${read('@nuxt/ui/runtime/index.css')}`
  const ours = [...names(ods)].filter((n) => !n.startsWith('--default-'))
  const theirs = names(nuxt)
  expect(ours.length).toBeGreaterThan(100)
  expect(theirs.size).toBeGreaterThan(100)
  expect(ours.filter((n) => theirs.has(n))).toEqual([])
  expect([...variants(ods)].filter((v) => variants(nuxt).has(v))).toEqual([])
  expect([...variants(nuxt)].sort()).toEqual(['dark', 'light'])
})
