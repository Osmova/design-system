import { fileURLToPath } from 'node:url'
import { compile } from 'sass'
import postcss from 'postcss'
import { parse, walk } from 'css-tree'

export const VARIANT_SCOPES = ['win', 'ink', 'one', 'term', 'shadcn', 'zen', 'default', 'glass']
export const DEFAULT_SCOPE = 'default'

export function ownerOfSelector(selector) {
  const owners = new Set()
  walk(parse(selector, { context: 'selector' }), { visit: 'ClassSelector', enter({ name }) {
    const owner = name === 'ods-reading' ? 'zen' : name.startsWith('ods-variant-') ? name.slice('ods-variant-'.length) : null
    if (owner === null) return
    if (!VARIANT_SCOPES.includes(owner)) throw new Error(`Unknown owner: ${selector}`)
    owners.add(owner)
  } })
  if (owners.size > 1) throw new Error(`Ambiguous owner: ${selector}`)
  return [...owners][0] ?? null
}

const LEAF_AT_RULES = new Set(['keyframes', 'font-face', 'property'])

function split(container, entries) {
  for (const node of [...container.nodes]) {
    if (node.type === 'rule') {
      const groups = []
      for (const selector of node.selectors) {
        const owner = ownerOfSelector(selector) ?? 'core'
        const last = groups.at(-1)
        if (last?.[0] === owner) last[1].push(selector)
        else groups.push([owner, [selector]])
      }
      for (const [owner, selectors] of groups) {
        const part = groups.length === 1 ? node : node.clone({ selectors })
        entries.push({ node: part, path: parents(node), owner })
      }
    } else if (node.type === 'atrule' && node.nodes && !LEAF_AT_RULES.has(node.name)) {
      split(node, entries)
    } else {
      const owner = node.type === 'atrule' && node.name === 'keyframes' ? VARIANT_SCOPES.find(name => node.params.startsWith(`ods-variant-${name}-`)) : undefined
      entries.push({ node, path: parents(node), owner: owner ?? 'core' })
    }
  }
}

function parents(node) {
  const chain = []
  for (let parent = node.parent; parent && parent.type !== 'root'; parent = parent.parent) chain.unshift(parent)
  return chain
}

function emit(entries) {
  const root = postcss.root()
  const clones = new Map()
  for (const { node, path } of entries) {
    let target = root
    for (const ancestor of path) {
      let clone = clones.get(ancestor)
      if (!clone) {
        clone = ancestor.clone({ nodes: [] })
        target.append(clone)
        clones.set(ancestor, clone)
      }
      target = clone
    }
    target.append(node.clone())
  }
  return root
}

// Each variant file is the complete stylesheet in its original rule order minus every other variant's rules,
// so equal-specificity ties resolve exactly as in the single bundle. `core` equals the `default` (Osmova) file.
export function partitionCss(css) {
  const root = postcss.parse(css)
  const entries = []
  split(root, entries)
  const out = { core: emit(entries.filter((entry) => entry.owner === 'core' || entry.owner === DEFAULT_SCOPE)).toString() }
  for (const name of VARIANT_SCOPES) {
    out[name] = emit(entries.filter((entry) => entry.owner === 'core' || entry.owner === name)).toString()
  }
  return out
}

// Anchored to the package, so callers from any cwd resolve @osmova/design-system the same way.
const PACKAGE_NODE_MODULES = fileURLToPath(new URL('../node_modules', import.meta.url))

export function compileEntry(path) {
  return compile(path, { style: 'compressed', loadPaths: [PACKAGE_NODE_MODULES], quietDeps: true, silenceDeprecations: ['if-function', 'import', 'global-builtin', 'color-functions', 'mixed-decls'] }).css
}
