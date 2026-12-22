// Expectation checks of the Tier 1 harness: what makes a case evidence (shape before any browser
// work, then each expected expression resolved on a probe appended to the page's body).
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
 * An expression the page does not parse, a token it does not set, one that is invalid once its var()
 * references are substituted (the probe would then show its inherited or initial value), or a
 * property the page does not compute is a failure, never a match. `assertions` counts comparisons.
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
    // var() substituted innermost first, as the cascade does: a reference the page does not set and
    // without fallback, or a substituted value the property rejects, is invalid at computed-value time.
    let value: string | null = expr
    while (value !== null && value.includes('var(')) {
      const at = value.lastIndexOf('var(')
      let depth = 0
      let end = -1
      for (let j = at + 3; j < value.length && end < 0; j++) if (value[j] === '(') depth++; else if (value[j] === ')' && --depth === 0) end = j
      const inner = end < 0 ? '' : value.slice(at + 4, end)
      const comma = inner.indexOf(',')
      const set = pcs.getPropertyValue((comma < 0 ? inner : inner.slice(0, comma)).trim()).trim()
      const sub = end < 0 ? null : set || (comma < 0 ? null : inner.slice(comma + 1).trim())
      value = sub === null ? null : value.slice(0, at) + sub + value.slice(end + 1)
    }
    const wanted = pcs.getPropertyValue(as)
    const got = cs.getPropertyValue(prop)
    probe.style.removeProperty(as)
    if (value === null) failures.push(`${key}: a var() without fallback is not set in this page (${expr})`)
    else if (!CSS.supports(as, value)) failures.push(`${key}: invalid at computed-value time: ${as}: ${value} (${expr})`)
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
