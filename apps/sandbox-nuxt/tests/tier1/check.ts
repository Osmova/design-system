// Expectation checks of the Tier 1 harness: what makes a case evidence (shape before any browser
// work, then each expected expression resolved in the page next to the measured element).
import type { Locator } from '@playwright/test'
import { COMPARED } from '../support'
import type { Tier1Case } from './cases'
import type { Expectations } from './expect/types'

/** Properties an expectation may assert: the compared paint and box set, plus the sizes skins set. */
export const SUPPORTED: ReadonlySet<string> = new Set([...COMPARED, 'min-height', 'min-width', 'width', 'column-gap', 'row-gap'])
/** `prop~` (the list contains a colour) is only meaningful on shadow lists. */
const LISTS: ReadonlySet<string> = new Set(['box-shadow'])

/** Problems of an expectation file, before anything is measured: each one makes its case fail. */
export function problems(expectations: Expectations, cases: readonly Tier1Case[], manifest: ReadonlySet<string>): string[] {
  const ids = new Set(cases.map((c) => c.id))
  const out: string[] = []
  for (const [id, want] of Object.entries(expectations)) {
    if (!ids.has(id)) out.push(`${id}: not a Tier 1 case`)
    if (!want || typeof want !== 'object' || Object.keys(want).length === 0) {
      out.push(`${id}: no assertion`)
      continue
    }
    for (const [key, expr] of Object.entries(want)) {
      const list = key.endsWith('~')
      const prop = list ? key.slice(0, -1) : key
      if (!(list ? LISTS : SUPPORTED).has(prop)) out.push(`${id}: ${key} is not a supported ${list ? 'list ' : ''}property`)
      if (typeof expr !== 'string' || !expr.trim()) {
        out.push(`${id}: ${key}: empty expression`)
        continue
      }
      let depth = 0
      for (const ch of expr) if ((depth += ch === '(' ? 1 : ch === ')' ? -1 : 0) < 0) break
      if (depth !== 0) out.push(`${id}: ${key}: unbalanced parentheses in ${expr}`)
      for (const m of expr.matchAll(/var\(\s*([^\s,)]+)/g)) if (!manifest.has(m[1])) out.push(`${id}: ${m[1]} is not a manifest token`)
    }
  }
  return out
}

export interface Row { failures: string[] | null, assertions?: number }

/** A component passes only when every case was expected, compared at least once, and held. */
export const componentResult = (missing: readonly string[], rows: readonly Row[]) =>
  (missing.length ? 'pending' : rows.every((r) => r.failures?.length === 0 && (r.assertions ?? 0) > 0) ? 'pass' : 'fail')

/**
 * Each expected CSS expression resolved on a probe in the same document, compared to the element.
 * An expression the page does not parse, a token it does not set, or a property it does not compute
 * is a failure, never an empty-equals-empty pass. `assertions` counts the comparisons made.
 */
export const verify = (target: Locator, expected: Record<string, string>) => target.evaluate((el, want) => {
  const { ods } = window as any
  const cs = getComputedStyle(el)
  const probe = document.createElement('div')
  probe.style.cssText = 'position:absolute;visibility:hidden;display:block;border-style:solid;outline-style:solid'
  document.body.append(probe)
  const failures: string[] = []
  let assertions = 0
  for (const [key, expr] of Object.entries(want)) {
    // `prop~`: the computed value (a shadow list) must contain the colour `expr` resolves to.
    const list = key.endsWith('~')
    const prop = list ? key.slice(0, -1) : key
    const as = list ? 'color' : prop
    probe.style.setProperty(as, expr)
    if (!probe.style.getPropertyValue(as)) {
      failures.push(`${key}: the page does not parse ${as}: ${expr}`)
      continue
    }
    const pcs = getComputedStyle(probe)
    const unset = [...expr.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)].filter((m) => !m[2] && !pcs.getPropertyValue(m[1]).trim()).map((m) => m[1])
    const wanted = pcs.getPropertyValue(as)
    const got = cs.getPropertyValue(prop)
    probe.style.removeProperty(as)
    if (unset.length) failures.push(`${key}: ${unset.join(', ')} not set in this page (${expr})`)
    else if (!wanted || !got) failures.push(`${key}: not computed (${got || '-'} / ${wanted || '-'})`)
    else {
      assertions++
      const px = /^-?[\d.]+px$/
      const ok = list ? got.includes(wanted)
        : /color$|^fill$|^stroke$/.test(prop) ? ods.same(got, wanted)
          : px.test(got) && px.test(wanted) ? Math.abs(parseFloat(got) - parseFloat(wanted)) <= 0.5
            : got === wanted
      if (!ok) failures.push(list ? `${key} ${got} lacks ${wanted} (${expr})` : `${prop}: ${got} != ${wanted} (${expr})`)
    }
  }
  probe.remove()
  return { failures, assertions }
}, expected)
