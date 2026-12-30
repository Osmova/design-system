import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createDesignController } from '@osmova/design-system'
import { createDesignSystemController, DEFAULT_DESIGN_SYSTEM_OPTIONS } from '@osmova/quasar-design-system'

// The key 0.12.x wrote, the facade's own key, and the core default key.
const LEGACY = 'bastvi.quasar-design-system.theme'
const FACADE = DEFAULT_DESIGN_SYSTEM_OPTIONS.storageKey
const CORE = 'ods.theme'
const record012 = { mode: 'dark', variant: 'shadcn', shadcnBaseColor: 'zinc', shadcnAccent: 'blue', inkColor: 'navy' }

const originals = Object.fromEntries(['window', 'document'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
afterEach(() => {
  for (const [name, descriptor] of Object.entries(originals)) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete globalThis[name]
  }
})

function browser(entries) {
  const classes = new Set()
  const body = {
    dataset: {}, classes,
    classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)), remove: (...names) => names.forEach((n) => classes.delete(n)) },
  }
  const storage = new Map(Object.entries(entries).map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]))
  globalThis.document = { body }
  globalThis.window = {
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  }
  return { body, storage }
}

test('the facade keeps the 0.12 default key it writes, after the rename map', () => {
  assert.equal(FACADE, 'osmova.ds.theme')
})

test('an existing 0.12 record is applied by an unconfigured 1.x facade and survives switching', () => {
  const env = browser({ [LEGACY]: record012 })
  const before = env.storage.get(LEGACY)
  const controller = createDesignSystemController()
  controller.initialize()
  for (const [field, value] of Object.entries(record012)) assert.equal(controller.state[field], value, field)
  assert.equal(controller.resolvedMode.value, 'dark')
  assert.equal(env.body.dataset.odsShadcnBaseColor, 'zinc')
  assert.equal(env.body.dataset.odsShadcnAccent, 'blue')
  assert.equal(env.body.classes.has('ods-variant-shadcn'), true)
  assert.equal(env.body.classes.has('ods-theme-dark'), true)
  assert.equal(env.storage.has(FACADE), false, 'reading writes nothing')

  controller.setVariant('ink')
  assert.equal(env.storage.get(LEGACY), before, 'the 0.12 record is never rewritten or deleted')
  assert.deepEqual(JSON.parse(env.storage.get(FACADE)), { ...record012, variant: 'ink', zenPalette: 'calm' })
  controller.destroy()

  const next = createDesignSystemController()
  next.initialize()
  assert.equal(next.variant.value, 'ink', 'the facade key wins over the 0.12 key once written')
  assert.equal(next.inkColor.value, 'navy')
  next.destroy()
  assert.equal(env.storage.get(LEGACY), before)
})

test('without its own record the facade reads the core key before the 0.12 key', () => {
  browser({ [CORE]: { mode: 'light', variant: 'zen' }, [LEGACY]: record012 })
  const controller = createDesignSystemController()
  controller.initialize()
  assert.equal(controller.variant.value, 'zen')
  assert.equal(controller.mode.value, 'light')
  controller.destroy()
})

test('an unreadable facade record is dropped and the 0.12 record still applies', () => {
  for (const broken of ['{broken', 'null']) {
    const env = browser({ [FACADE]: broken, [LEGACY]: record012 })
    const controller = createDesignSystemController()
    controller.initialize()
    assert.equal(env.storage.has(FACADE), false)
    assert.equal(controller.variant.value, 'shadcn')
    assert.equal(env.storage.get(LEGACY), JSON.stringify(record012))
    controller.destroy()
  }
})

test('persist:false reads no record, including the 0.12 one', () => {
  browser({ [LEGACY]: record012 })
  const controller = createDesignSystemController({ persist: false, variant: 'one' })
  controller.initialize()
  assert.equal(controller.variant.value, 'one')
  assert.equal(controller.mode.value, 'system')
  controller.destroy()
})

test('a core controller reads the record the facade writes, and the 0.12 record', () => {
  const env = browser({ [LEGACY]: record012 })
  const legacy = createDesignController({ target: null })
  legacy.start()
  assert.equal(legacy.get().variant, 'shadcn')
  assert.equal(legacy.get().shadcnBaseColor, 'zinc')
  legacy.destroy()

  const facade = createDesignSystemController({ persist: true })
  facade.initialize()
  facade.setVariant('term')
  facade.destroy()
  const core = createDesignController({ target: null })
  core.start()
  assert.equal(core.get().variant, 'term')
  core.destroy()
  assert.equal(env.storage.get(LEGACY), JSON.stringify(record012))
})

test('an unreadable record under a configured core or 0.12 key is never deleted', () => {
  for (const key of [CORE, LEGACY]) {
    for (const broken of ['{broken', 'null']) {
      const env = browser({ [key]: broken })
      const controller = createDesignSystemController({ storageKey: key, variant: 'one' })
      controller.initialize()
      assert.equal(env.storage.get(key), broken, `${key} ${broken}`)
      assert.equal(controller.variant.value, 'one')
      controller.destroy()
    }
  }
})

// 0.12 kept a selection made before initialize, and across destroy and initialize again.
test('persist:false keeps the selection made before initialize and across a restart', () => {
  browser({})
  const controller = createDesignSystemController({ persist: false })
  controller.setVariant('ink')
  controller.setDark()
  controller.initialize()
  assert.deepEqual([controller.variant.value, controller.mode.value, controller.resolvedMode.value], ['ink', 'dark', 'dark'])
  controller.setVariant('one')
  controller.setLight()
  controller.destroy()
  controller.initialize()
  assert.deepEqual([controller.variant.value, controller.mode.value, controller.resolvedMode.value], ['one', 'light', 'light'])
  controller.destroy()
})
