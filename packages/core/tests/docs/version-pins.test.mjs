import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('../../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const pkg = JSON.parse(read('package.json'))
const files = ['README.md', ...readdirSync(new URL('docs/', root)).filter((name) => name.endsWith('.md')).map((name) => `docs/${name}`)]
const VERSION = String.raw`(\d+\.\d+\.\d+(?:-[a-z]+\.\d+)?)`

function assertPins(pattern, expected) {
  const pins = files.flatMap((file) => [...read(file).matchAll(pattern)].map((match) => ({ file, version: match[1] })))
  assert.ok(pins.length > 0, `no pin matches ${pattern}`)
  for (const { file, version } of pins) assert.equal(version, expected, file)
}

test('the README and docs pin the version in package.json', () => {
  assertPins(new RegExp(`@osmova/design-system@${VERSION}`, 'g'), pkg.version)
  assertPins(new RegExp(`osmova-design-system-${VERSION}`, 'g'), pkg.version)
})

test('the README pins the tested daisyUI version', () => {
  assertPins(new RegExp(`daisyui@${VERSION}`, 'g'), pkg.devDependencies.daisyui)
})

test('the Nuxt consumer app installs the tarball of the current version', () => {
  for (const file of ['package.json', 'pnpm-lock.yaml']) {
    const pins = [...read(`../../apps/consumer-nuxt-zen/${file}`).matchAll(/vendor\/osmova-design-system-(.+?)\.tgz/g)].map((match) => match[1])
    assert.deepEqual([...new Set(pins)], [pkg.version], `apps/consumer-nuxt-zen/${file} names an old core tarball: see step 4 of RELEASING.md`)
  }
})
