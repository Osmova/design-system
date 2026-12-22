// Rendered ownership: walks /tier1 (overlays opened one at a time) and records, for every node, the
// Nuxt UI component that rendered it and its data-slot. Slots the candidates do not list and nodes
// without a data-slot become rendered entries. ODS_INVENTORY_WRITE=1 writes the file; otherwise the
// walk must equal the committed one.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { ODS } from '../playwright.config'
import { seed, settle } from './support'

const CANDIDATES = 'inventory/nuxt-ui.candidates.json'
const RENDERED = 'inventory/nuxt-ui.rendered.json'
const OVERLAYS = [
  { trigger: '#t1-tooltip-trigger', by: 'hover' },
  { trigger: '#t1-menu-trigger', by: 'click' },
  { trigger: '#t1-select', by: 'click' },
  { trigger: '#t1-dialog-trigger', by: 'click' },
] as const

interface Row { owner: string, slot: string | null, tag: string | null, under: string | null }

const WALK = ({ names, slotsOf }: { names: string[], slotsOf: Record<string, string[]> }) => {
  const known = new Set(names)
  // Nuxt UI components without a theme (and so without a `ui` prop) that still render nodes.
  const themeless = new Set(['App', 'Icon', 'LinkBase', 'OverlayProvider', 'Theme'])
  // The page instance: nodes its own template creates (including slot content it passes to Nuxt UI)
  // belong to the app, not to a Nuxt UI component.
  const page = (document.querySelector('#t1') as any).__vueParentComponent
  // The Nuxt UI components above a node, nearest first, starting from the instance whose render
  // created the vnode (Nuxt registers them as `U<Name>`).
  const chain = (el: Element) => {
    const out: string[] = []
    for (let i = (el as any).__vnode?.ctx ?? (el as any).__vueParentComponent; i && i !== page; i = i.parent) {
      const raw: string = i.type.__name ?? i.type.name ?? ''
      const name = known.has(raw) ? raw : raw.startsWith('U') && known.has(raw.slice(1)) ? raw.slice(1) : null
      const props = i.type.props
      const hasUi = props && (Array.isArray(props) ? props.includes('ui') : 'ui' in props)
      if (name && (hasUi || themeless.has(name))) out.push(name)
    }
    return out
  }
  // A slotted node belongs to the nearest component whose theme or template names that slot (a
  // Button's `base` is rendered by LinkBase); an unslotted node to the nearest component.
  const ownerOf = (el: Element) => {
    const owners = chain(el)
    const slot = el.getAttribute('data-slot')
    return (slot && owners.find((name) => slotsOf[name]?.includes(slot))) || owners[0] || null
  }
  const rows = new Map<string, Row>()
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('svg') && el.tagName !== 'svg') continue
    if (el.closest('#switcher')) continue
    const owner = ownerOf(el)
    if (!owner) continue
    const slot = el.getAttribute('data-slot')
    let under: string | null = null
    if (!slot) {
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (p.hasAttribute('data-slot') && ownerOf(p) === owner) { under = p.getAttribute('data-slot'); break }
      }
    }
    const row = { owner, slot, tag: slot ? null : el.tagName.toLowerCase(), under }
    rows.set(JSON.stringify(row), row)
  }
  return [...rows.values()]
}

test('every node rendered on /tier1 has a Nuxt UI owner and is a candidate or a recorded rendered entry', async ({ page }) => {
  const candidates = JSON.parse(readFileSync(CANDIDATES, 'utf8'))
  // Short names as Vue registers them; a top-level component wins over a same-named prose one.
  const entries = Object.entries(candidates.components as Record<string, any>).sort(([a], [b]) => b.split('/').length - a.split('/').length)
  const byName = Object.fromEntries(entries.map(([n, v]) => [n.split('/').pop()!, v]))
  const names = Object.keys(byName)
  const slotsOf = Object.fromEntries(entries.map(([n, v]) => [n.split('/').pop()!, [...v.slots, ...v.dataSlots]]))
  await seed(page, ODS, { variant: 'default', mode: 'light' })
  await page.goto('/tier1', { waitUntil: 'networkidle' })
  // Devtools hooks must expose owners, or the walk would silently find nothing.
  expect(await page.evaluate(() => Boolean((document.querySelector('#t1-button') as any)?.__vueParentComponent))).toBe(true)
  const rows = new Map<string, Row>()
  const add = (found: Row[]) => { for (const r of found) rows.set(JSON.stringify(r), r) }
  add(await page.evaluate(WALK, { names, slotsOf }))
  for (const overlay of OVERLAYS) {
    const trigger = page.locator(overlay.trigger)
    if (overlay.by === 'click') await trigger.click()
    else await trigger.hover()
    await page.waitForSelector('[data-state=open], [data-state=delayed-open], [data-state=instant-open]')
    await settle(page)
    add(await page.evaluate(WALK, { names, slotsOf }))
    await page.keyboard.press('Escape')
    await page.mouse.move(0, 0)
    await expect(page.locator('[role=dialog], [role=menu], [role=listbox]')).toHaveCount(0)
  }

  const components: Record<string, { slots: string[], unslotted: Array<{ tag: string, under: string | null }>, extraSlots: string[] }> = {}
  for (const r of [...rows.values()].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))) {
    const entry = (components[r.owner] ??= { slots: [], unslotted: [], extraSlots: [] })
    if (r.slot) {
      if (!entry.slots.includes(r.slot)) entry.slots.push(r.slot)
      const known = [...byName[r.owner].slots, ...byName[r.owner].dataSlots]
      if (!known.includes(r.slot) && !entry.extraSlots.includes(r.slot)) entry.extraSlots.push(r.slot)
    } else {
      entry.unslotted.push({ tag: r.tag!, under: r.under })
    }
  }
  const rendered = { library: candidates.library, version: candidates.version, sourceHash: candidates.sourceHash, fixture: '/tier1', components }
  const text = `${JSON.stringify(rendered, null, 2)}\n`
  // Positive probe: every Tier 1 Nuxt UI component the page uses was walked.
  for (const name of ['Button', 'FormField', 'Input', 'Textarea', 'Select', 'Checkbox', 'RadioGroup', 'Switch', 'Card', 'Badge',
    'Avatar', 'Separator', 'Alert', 'Progress', 'Tooltip', 'DropdownMenuContent', 'Modal', 'Tabs']) {
    expect(components[name], `${name} rendered`).toBeTruthy()
  }
  if (process.env.ODS_INVENTORY_WRITE === '1') writeFileSync(RENDERED, text)
  else {
    expect(existsSync(RENDERED), `${RENDERED} missing: run with --update-inventory`).toBe(true)
    expect(JSON.parse(text)).toEqual(JSON.parse(readFileSync(RENDERED, 'utf8')))
  }
})
