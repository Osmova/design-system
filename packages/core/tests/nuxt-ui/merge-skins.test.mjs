import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ODS_TAILWIND_KEYS, mergeSkins, odsTwMergeConfig } from '@osmova/design-system/nuxt-ui'

// mergeSkins builds null-prototype dictionaries; compare their content as plain data.
const plain = (value) => JSON.parse(JSON.stringify(value))

const shadcn = {
  variant: 'shadcn',
  ui: {
    button: {
      slots: { base: 'h-[var(--s-h)]', label: ['s-label'] },
      variants: { size: { md: { base: 's-md', leadingIcon: 's-icon' } }, block: { true: 's-block' } },
      compoundVariants: [{ color: 'primary', variant: 'solid', class: 's-compound' }],
    },
  },
}
const base = {
  variant: 'default',
  ui: {
    button: {
      slots: { base: ['d-base', 'd-base-2'] },
      variants: { size: { md: 'd-md' }, block: { true: { base: 'd-block' } } },
      compoundVariants: [{ color: 'primary', variant: 'solid', class: 'd-compound' }],
    },
    input: { slots: { base: 'd-input' } },
  },
}

test('mergeSkins concatenates slots and variant values per slot in canonical order, whatever the argument order', () => {
  for (const skins of [[base, shadcn], [shadcn, base]]) {
    const ui = mergeSkins(skins)
    assert.deepEqual(plain(ui.button.slots), { base: 'd-base d-base-2 h-[var(--s-h)]', label: 's-label' })
    assert.deepEqual(plain(ui.button.variants.size.md), { base: 'd-md s-md', leadingIcon: 's-icon' })
    assert.deepEqual(plain(ui.button.variants.block.true), { base: 'd-block s-block' })
    assert.deepEqual(ui.button.compoundVariants.map((c) => c.class), ['d-compound', 's-compound'])
    assert.deepEqual(plain(ui.input), { slots: { base: 'd-input' } })
    assert.equal('defaultVariants' in ui.button, false)
  }
})

test('the app config merges last by the same rules and alone sets defaultVariants', () => {
  const ui = mergeSkins([base], {
    colors: { primary: 'blue' },
    button: { slots: { base: 'app-base' }, compoundVariants: [{ color: 'neutral', class: 'app' }], defaultVariants: { size: 'lg' } },
    card: { slots: { root: 'app-card' } },
  })
  assert.equal(ui.button.slots.base, 'd-base d-base-2 app-base')
  assert.deepEqual(ui.button.compoundVariants.map((c) => c.class), ['d-compound', 'app'])
  assert.deepEqual(plain(ui.button.defaultVariants), { size: 'lg' })
  assert.deepEqual(plain(ui.colors), { primary: 'blue' })
  assert.deepEqual(plain(ui.card), { slots: { root: 'app-card' } })
})

test('mergeSkins rejects skin defaultVariants, unknown keys, unknown and repeated variants', () => {
  assert.throws(() => mergeSkins([{ variant: 'default', ui: { button: { defaultVariants: { size: 'sm' } } } }]), /defaultVariants/)
  assert.throws(() => mergeSkins([{ variant: 'default', ui: { button: { slot: { base: 'x' } } } }]), /unknown keys: slot/)
  assert.throws(() => mergeSkins([{ variant: 'material', ui: {} }]), /unknown skin variant/)
  assert.throws(() => mergeSkins([base, base]), /given twice/)
})

test('the twMerge config registers every ODS key and keeps the app tv config', () => {
  const ui = mergeSkins([], { tv: { twMerge: true, twMergeConfig: { extend: { theme: { color: ['brand'] } }, cacheSize: 10 } } })
  assert.equal(ui.tv.twMerge, true)
  assert.equal(ui.tv.twMergeConfig.cacheSize, 10)
  assert.deepEqual(ui.tv.twMergeConfig.extend.theme.color, ['brand', ...ODS_TAILWIND_KEYS.color])
  for (const group of ['color', 'radius', 'spacing', 'text', 'shadow']) {
    assert.ok(odsTwMergeConfig.extend.theme[group].length > 0, group)
    assert.deepEqual(mergeSkins([]).tv.twMergeConfig.extend.theme[group], [...ODS_TAILWIND_KEYS[group]])
  }
  assert.ok(ODS_TAILWIND_KEYS.text.includes('ods-body') && ODS_TAILWIND_KEYS.color.includes('ods-primary'))
})

test('mergeSkins refuses __proto__, constructor and prototype keys from JSON input at every depth', () => {
  const skin = (ui) => [{ variant: 'default', ui: JSON.parse(ui) }]
  const cases = [
    () => mergeSkins(skin('{"__proto__": {"slots": {"base": "x"}}}')),
    () => mergeSkins(skin('{"constructor": {"slots": {"base": "x"}}}')),
    () => mergeSkins(skin('{"button": {"slots": {"__proto__": "x"}}}')),
    () => mergeSkins(skin('{"button": {"variants": {"__proto__": {"md": "x"}}}}')),
    () => mergeSkins(skin('{"button": {"variants": {"size": {"prototype": "x"}}}}')),
    () => mergeSkins(skin('{"button": {"variants": {"size": {"md": {"__proto__": "x"}}}}}')),
    () => mergeSkins(skin('{"button": {"compoundVariants": [{"__proto__": {"class": "x"}}]}}')),
    () => mergeSkins([], JSON.parse('{"__proto__": {"slots": {"base": "x"}}}')),
    () => mergeSkins([], JSON.parse('{"button": {"defaultVariants": {"__proto__": {"size": "xl"}}}}')),
    () => mergeSkins([], JSON.parse('{"tv": {"twMergeConfig": {"extend": {"theme": {"__proto__": ["x"]}}}}}')),
  ]
  for (const run of cases) assert.throws(run, /unsafe key/, run.toString())
  assert.equal(Object.prototype.slots, undefined)
  assert.equal({}.base, undefined)
})

test('mergeSkins reads only own properties: Object.prototype names are ordinary keys', () => {
  const ui = mergeSkins([], { toString: 'app value', hasOwnProperty: { slots: { base: 'a' } } })
  assert.equal(Object.getPrototypeOf(ui), null)
  assert.equal(ui.toString, 'app value')
  assert.deepEqual(plain(ui.hasOwnProperty), { slots: { base: 'a' } })
  const merged = mergeSkins([{ variant: 'default', ui: { button: { slots: { toString: 'b' }, variants: { valueOf: { constructorx: 'c' } } } } }])
  assert.deepEqual(plain(merged.button.slots), { toString: 'b' })
  assert.deepEqual(plain(merged.button.variants), { valueOf: { constructorx: 'c' } })
})

test('every dictionary mergeSkins builds has a null prototype', () => {
  const ui = mergeSkins([base, shadcn], { button: { defaultVariants: { size: 'lg' } }, tv: { twMergeConfig: { extend: { theme: { color: ['brand'] } } } } })
  const built = [
    ui, ui.button, ui.button.slots, ui.button.variants, ui.button.variants.size, ui.button.variants.size.md,
    ui.button.variants.block.true, ui.button.defaultVariants, ui.input, ui.input.slots,
    ui.tv, ui.tv.twMergeConfig, ui.tv.twMergeConfig.extend, ui.tv.twMergeConfig.extend.theme,
  ]
  for (const [i, value] of built.entries()) assert.equal(Object.getPrototypeOf(value), null, `dictionary ${i}`)
  // With no prototype, even a stray "__proto__" assignment can only create an own key.
  const slots = ui.button.slots
  slots.__proto__ = { polluted: true }
  assert.equal(Object.getPrototypeOf(slots), null)
  assert.equal(slots.polluted, undefined)
})

test('an app config written for a component before a skin covered it keeps its compound slots, in order', async () => {
  // Valid in Nuxt UI; alpha.3 passed it through because no skin styled NavigationMenu.
  const mine = [{ slots: ['link'], orientation: 'vertical', class: 'underline' }, { slots: ['link', 'item'], class: 'app' }]
  for (const variant of ['zen', 'ink']) {
    const { [`${variant}Skin`]: skin } = await import(`@osmova/design-system/nuxt-ui/skins/${variant}`)
    assert.ok(skin.ui.navigationMenu, `${variant} styles NavigationMenu`)
    const ui = mergeSkins([skin], { navigationMenu: { compoundSlots: mine } })
    assert.deepEqual(plain(ui.navigationMenu.compoundSlots), mine)
    assert.deepEqual(plain(ui.navigationMenu.slots), plain(mergeSkins([skin]).navigationMenu.slots))
  }
  const first = { variant: 'default', ui: { button: { compoundSlots: [{ slots: ['base'], class: 'skin' }] } } }
  assert.deepEqual(mergeSkins([first], { button: { compoundSlots: [{ slots: ['base'], class: 'app' }] } }).button.compoundSlots.map((c) => c.class), ['skin', 'app'])
})
