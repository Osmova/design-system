import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { loadCatalogSources, validateCatalog } from '../../catalog/validation.mjs'
import { buildNativeInventory, buildProofStatus, stableStringify } from '../../scripts/catalog-generate.mjs'

const baseline = loadCatalogSources()
const checker = new URL('../../scripts/catalog-check.mjs', import.meta.url)
const validate = (snapshot) => validateCatalog(snapshot).errors
const clone = () => structuredClone(baseline)
const jsonEdit = (snapshot, name, mutate) => {
  const data = JSON.parse(snapshot.files[name])
  mutate(data)
  snapshot.files[name] = JSON.stringify(data)
}
const manifestEdit = (s, fn) => jsonEdit(s, 'catalog/manifest.json', fn)

test('the checker CLI runs from a symlinked path with a space and a #', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ods-catalog-link-'))
  try {
    const link = path.join(dir, 'pkg dir #1')
    symlinkSync(new URL('../..', import.meta.url).pathname, link)
    const result = spawnSync(process.execPath, [path.join(link, 'scripts/catalog-check.mjs')], { encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /catalog-check: OK/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('CLI and pure validator pass the actual proof tree', () => {
  assert.deepEqual(validate(baseline), [])
  const result = spawnSync(process.execPath, [checker.pathname], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /4 proof cases/)
})

const STORIES = '../../apps/storybook/stories'
// Regenerates the inventory from the mutated snapshot so the complete gate reads honest rows.
const regenerate = (snapshot) => {
  const manifest = JSON.parse(snapshot.files['catalog/manifest.json'])
  const inventory = buildNativeInventory(manifest, snapshot.quasarVersion, snapshot.quasarSource, snapshot.atlas, snapshot.files)
  snapshot.files['catalog/native-inventory.json'] = stableStringify(inventory)
  snapshot.files['catalog/proof-status.json'] = stableStringify(buildProofStatus(manifest, inventory, snapshot.quasarVersion))
  return snapshot
}

test('complete passes on the actual tree and fails on actual planned rows once their story evidence goes', () => {
  assert.deepEqual(validateCatalog(baseline, { complete: true }).errors, [])
  const stripped = clone()
  delete stripped.files[`${STORIES}/Components/Navigation/QRouteTab.stories.ts`]
  stripped.files[`${STORIES}/Components/Plugins/Notify.stories.ts`] = stripped.files[`${STORIES}/Components/Plugins/Notify.stories.ts`].replace('$q.notify(', 'void (')
  delete stripped.files['../../apps/gallery/src/sections/WindowSection.vue']
  const errors = validateCatalog(regenerate(stripped), { complete: true }).errors
  for (const name of ['QRouteTab', 'Notify', 'QWindow']) assert.ok(errors.includes(`PLANNED ${name}: no implemented proof or rendering story`), name)
  assert.deepEqual(validate(stripped), [], 'proof mode stays green with planned rows')
  const expanded = clone()
  manifestEdit(expanded, (m) => m.cases.push({ ...m.cases[0], id: 'future/planned', order: 5, disposition: 'planned' }))
  assert.ok(!validateCatalog(expanded, { complete: true }).errors.some((e) => /four cases/.test(e)))
  assert.ok(validateCatalog(expanded, { complete: true }).errors.includes('PLANNED case future/planned'))
})

test('story coverage needs the tag rendered in the named or parent story, not a same-named file', () => {
  const comment = regenerate((() => {
    const s = clone()
    const file = `${STORIES}/Components/Navigation/QToolbarTitle.stories.ts`
    s.files[file] = s.files[file].replace("tag: 'q-toolbar-title'", "tag: 'div'")
    return s
  })())
  const row = JSON.parse(comment.files['catalog/native-inventory.json']).exports.find((r) => r.name === 'QToolbarTitle')
  assert.equal(row.proofStatus, 'planned')
  const child = regenerate((() => {
    const s = clone()
    const file = `${STORIES}/Components/Data display/QList.stories.ts`
    s.files[file] = s.files[file].replaceAll('q-item-label', 'div')
    return s
  })())
  // QItem's own story still renders QItemLabel, but only the owning parent (QList) or a QItemLabel story counts.
  assert.equal(JSON.parse(child.files['catalog/native-inventory.json']).exports.find((r) => r.name === 'QItemLabel').proofStatus, 'planned')
})

const faults = [
  ['missing-fixture-row', (s) => jsonEdit(s, 'catalog/fixtures/actions-button.fixture.json', (f) => f.fixtures.controls.shift()), /fixture rows\/defaults drift: actions\/button/],
  ['stale-inventory', (s) => jsonEdit(s, 'catalog/native-inventory.json', (i) => i.counts.exports++), /native-inventory.json is stale/],
  ['missing-adapter-export', (s) => { s.files['../../apps/storybook/stories/Conformance/CatalogProof.stories.ts'] = s.files['../../apps/storybook/stories/Conformance/CatalogProof.stories.ts'].replace('export const buttonProof', 'const buttonProof') }, /storybook static export missing: buttonProof/],
  ['unknown-case-export', (s) => manifestEdit(s, (m) => m.cases[0].nativeExports.push('QNotARealComponent')), /unknown quasar exports: QNotARealComponent/],
  ['missing-demo-file', (s) => { delete s.files['catalog/demos/OdsButtonDemo.vue'] }, /demo file missing: actions\/button/],
  ['drop-controlled-key', (s) => manifestEdit(s, (m) => m.cases[0].controls.shift()), /control rows mismatch: actions\/button/],
  ['removed-story-still-claimed', (s) => { delete s.files['../../apps/storybook/stories/Components/Navigation/QPageScroller.stories.ts'] }, /native-inventory.json is stale or claims unbacked coverage/],
  ['planned-as-covered', (s) => jsonEdit(s, 'catalog/native-inventory.json', (i) => { i.exports.find((r) => r.name === 'QRouteTab').proofStatus = 'covered-via-parent' }), /native-inventory.json is stale or claims unbacked coverage/],
]

for (const [name, mutate, diagnostic] of faults) {
  test(`real source fault: ${name}`, () => {
    const snapshot = clone()
    mutate(snapshot)
    assert.notDeepEqual(snapshot, baseline, 'fault must actually change input')
    const assertDetected = (validator) => {
      const errors = validator(snapshot)
      assert.ok(errors.some((e) => diagnostic.test(e)), `missing specific diagnostic ${diagnostic}: ${errors.join('\n')}`)
    }
    assertDetected(validate)
    // The same harness must reject a disabled validator, not just accept exit 1.
    assert.throws(() => assertDetected(() => []), assert.AssertionError)
  })
}

test('mutation control: removing bindings is detected despite retained props and comments', () => {
  const snapshot = clone()
  snapshot.files['catalog/demos/OdsButtonDemo.vue'] = snapshot.files['catalog/demos/OdsButtonDemo.vue'].replaceAll(':loading="loading"', '<!-- loading -->')
  // Keep valid template syntax and the TypeScript prop declaration intact.
  snapshot.files['catalog/demos/OdsButtonDemo.vue'] = snapshot.files['catalog/demos/OdsButtonDemo.vue'].replaceAll('<!-- loading -->', '')
  snapshot.files['catalog/demos/OdsButtonDemo.vue'] += '\n<!-- loading is still declared -->'
  const assertDetected = (validator) => assert.ok(validator(snapshot).some((e) => e === 'demo template binding missing: actions/button/loading'))
  assertDetected(validate)
  assert.throws(() => assertDetected(() => []), assert.AssertionError)
})

test('split-only loading loss and render-adapter loss are independently detected', () => {
  const split = clone()
  split.files['catalog/demos/OdsButtonDemo.vue'] = split.files['catalog/demos/OdsButtonDemo.vue'].replace(':loading="loading"', '')
  assert.ok(validate(split).includes('button branch loading binding missing: QBtnDropdown'))
  const adapter = clone()
  adapter.files['../../apps/storybook/stories/Conformance/CatalogProof.stories.ts'] = adapter.files['../../apps/storybook/stories/Conformance/CatalogProof.stories.ts'].replace('loading: Boolean(args.loading)', 'loading: false /* args.loading */')
  assert.ok(validate(adapter).includes('storybook render binding missing: actions/button/loading'))
})

test('loader reads a real temporary source tree, including a missing demo', () => {
  const tmp = mkdtempSync(path.join(tmpdir(), 'ods-catalog-'))
  const root = path.join(tmp, 'packages', 'quasar')
  const write = (name, data) => { mkdirSync(path.dirname(path.join(root, name)), { recursive: true }); writeFileSync(path.join(root, name), data) }
  try {
    for (const [name, text] of Object.entries(baseline.files)) write(name, text)
    write('node_modules/quasar/src/components.js', baseline.quasarSource)
    write('node_modules/quasar/package.json', JSON.stringify({ version: baseline.quasarVersion }))
    // Only hook IDs are used by the loader's independent reference inventory.
    write('../../apps/gallery/tests/visual/atlas-families.ts', readFileSync(new URL('../../../../apps/gallery/tests/visual/atlas-families.ts', import.meta.url), 'utf8'))
    assert.deepEqual(validate(loadCatalogSources(root)), [])
    rmSync(path.join(root, 'catalog/demos/OdsButtonDemo.vue'))
    assert.ok(validate(loadCatalogSources(root)).includes('demo file missing: actions/button'))
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})
