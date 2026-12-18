// Node side of a 0.x consumer: every runtime entrypoint loads, and the stored preference round-trips.
// Usage: node ssr.mjs write|read <storage.json>
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const [mode, file] = process.argv.slice(2)
const storage = new Map(mode === 'read' ? Object.entries(JSON.parse(readFileSync(file, 'utf8'))) : [])
globalThis.window = {
  localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
}

const pkg = await import('@osmova/quasar-design-system')
for (const entry of ['runtime', 'tokens', 'themes', 'icons/quasar-icon-set', 'icons/lucide-icon-set', 'layout']) {
  await import(`@osmova/quasar-design-system/${entry}`)
}
assert.ok(pkg.QDS_TOKENS.length > 0)
assert.equal(typeof pkg.qdsIconSet, 'object')

const controller = pkg.createDesignSystemController({ target: null })
controller.initialize()
const selected = () => ({
  mode: controller.mode.value, variant: controller.variant.value,
  shadcnBaseColor: controller.shadcnBaseColor.value, shadcnAccent: controller.shadcnAccent.value,
})
const expected = { mode: 'dark', variant: 'shadcn', shadcnBaseColor: 'zinc', shadcnAccent: 'blue' }

if (mode === 'write') {
  controller.setVariant('shadcn')
  controller.setShadcnBaseColor('zinc')
  controller.setShadcnAccent('blue')
  controller.setDark()
  assert.deepEqual(selected(), expected)
  writeFileSync(file, JSON.stringify(Object.fromEntries(storage)))
  console.log(JSON.stringify({ wrote: Object.fromEntries(storage) }))
} else {
  const before = Object.fromEntries(storage)
  assert.deepEqual(selected(), expected, 'the stored preference applies')
  assert.deepEqual(Object.fromEntries(storage), before, 'reading changes no record')
  controller.setVariant('ink')
  for (const [key, value] of Object.entries(before)) assert.equal(storage.get(key), value, `${key} survives switching`)
  console.log(JSON.stringify({ read: before, applied: expected, after: Object.fromEntries(storage) }))
}
controller.destroy()
