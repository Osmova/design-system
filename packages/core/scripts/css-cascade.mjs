// Custom properties of <html> and their colours, computed from CSS text for the adapter tests.
import { ident, parse } from 'css-tree'
import postcss from 'postcss'

// [matches, specificity as ids * 1e4 + classes * 100 + types], or null for a selector it cannot weigh.
function match(selector, { attrs, classes = [] }) {
  let matched = true, weight = 0
  for (const node of selector.children) {
    if (node.type === 'AttributeSelector' && node.value) { weight += 100; matched &&= attrs[node.name.name] === (node.value.value ?? node.value.name) }
    else if (node.type === 'AttributeSelector') { weight += 100; matched &&= node.name.name in attrs }
    else if (node.type === 'ClassSelector') { weight += 100; matched &&= classes.includes(ident.decode(node.name)) }
    else if (node.type === 'TypeSelector') { weight += node.name === '*' ? 0 : 1; matched &&= ['html', '*'].includes(node.name) }
    else if (node.type === 'Combinator') matched = false // <html> has no parent
    else if (node.type === 'PseudoClassSelector' && node.name === 'root') weight += 100
    else if (node.type === 'PseudoClassSelector' && ['is', 'where', 'not'].includes(node.name)) {
      const inner = [...node.children.first.children].map((s) => match(s, { attrs, classes }))
      if (inner.includes(null)) return null
      if (node.name !== 'where') weight += Math.max(...inner.map(([, w]) => w))
      matched &&= inner.some(([m]) => m) !== (node.name === 'not')
    } else return null
  }
  return [matched, weight]
}

// Later sheets come later in the cascade; unlayered rules outweigh layered ones. Conditional rules are skipped.
export function cascade(sheets, element) {
  const found = []
  sheets.forEach((css) => postcss.parse(css).walkRules((rule) => {
    const layered = rule.parent.type === 'atrule' && rule.parent.name === 'layer'
    if (rule.parent.type !== 'root' && !layered) return
    for (const selector of parse(rule.selector, { context: 'selectorList' }).children) {
      const result = match(selector, element)
      if (result?.[0]) found.push({ layered, weight: result[1], rule })
    }
  }))
  found.sort((a, b) => Number(b.layered) - Number(a.layered) || a.weight - b.weight)
  const values = {}
  for (const { rule } of found) rule.each((d) => { if (d.type === 'decl') values[d.prop] = d.value })
  return values
}

function split(text) {
  const parts = ['']
  let depth = 0
  for (const c of text) {
    depth += (c === '(') - (c === ')')
    if (c === ',' && !depth) parts.push('')
    else parts[parts.length - 1] += c
  }
  return parts.map((part) => part.trim())
}

export function resolve(values, text, seen = []) {
  for (let at; (at = text.indexOf('var(')) >= 0;) {
    let end = at + 4
    for (let depth = 1; depth; end++) depth += (text[end] === '(') - (text[end] === ')')
    const [name, ...fallback] = split(text.slice(at + 4, end - 1))
    if (seen.includes(name)) throw new Error(`${name} reads itself`)
    if (!(name in values) && !fallback.length) throw new Error(`${name} is not set`)
    text = text.slice(0, at) + resolve(values, values[name] ?? fallback.join(', '), [...seen, name]) + text.slice(end)
  }
  return text.trim()
}

const NAMED = { transparent: '#0000', white: '#fff', black: '#000', whitesmoke: '#f5f5f5' }

// [r, g, b, a] in 0..1. Throws on a syntax it does not know, so that no pair is skipped.
export function color(text) {
  text = NAMED[text.trim()] ?? text.trim()
  let m
  if ((m = text.match(/^#([\da-f]{3,8})$/i))) {
    const hex = m[1].length < 5 ? [...m[1]].map((c) => c + c).join('') : m[1]
    return [0, 2, 4, 6].map((i) => (i < hex.length ? parseInt(hex.slice(i, i + 2), 16) / 255 : 1))
  }
  if ((m = text.match(/^rgba?\(([\d.,%/\s]+)\)$/))) {
    const [r, g, b, a = '1'] = m[1].split(/[\s,/]+/).filter(Boolean)
    return [...[r, g, b].map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : v / 255)), a.endsWith('%') ? parseFloat(a) / 100 : Number(a)]
  }
  if ((m = text.match(/^color-mix\(in srgb,(.+)\)$/s))) {
    const [a, b] = split(m[1]).map((part) => part.match(/^(.+?)(?:\s+([\d.]+)%)?$/s))
    const pa = a[2] !== undefined ? a[2] / 100 : b[2] !== undefined ? 1 - b[2] / 100 : 0.5
    const [x, y] = [color(a[1]), color(b[1])]
    const alpha = x[3] * pa + y[3] * (1 - pa)
    return [...[0, 1, 2].map((i) => (alpha ? (x[i] * x[3] * pa + y[i] * y[3] * (1 - pa)) / alpha : 0)), alpha]
  }
  throw new Error(`unknown colour ${text}`)
}

export const over = (top, under, opacity = 1) => [...[0, 1, 2].map((i) => top[i] * top[3] * opacity + under[i] * (1 - top[3] * opacity)), 1]

export function contrast(a, b) {
  const [x, y] = [a, b].map((c) => c.slice(0, 3).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)).sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
