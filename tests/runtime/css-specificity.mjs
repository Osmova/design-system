import { fromPlainObject, generate, parse } from 'css-tree'

const sum = (a,b) => a.map((v,i)=>v+b[i])
const cmp = (a,b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2]
const list = (node) => node?.children?.toArray() ?? []
function spec(node) {
  if (node.type==='SelectorList') return list(node).map(spec).sort(cmp).at(-1) ?? [0,0,0]
  if (node.type==='IdSelector') return [1,0,0]
  if (node.type==='TypeSelector') return [0,0,Number(!node.name.endsWith('*'))]
  if (node.type==='PseudoElementSelector') return sum([0,0,1], list(node).reduce((s,n)=>sum(s,spec(n)),[0,0,0]))
  if (node.type==='ClassSelector' || node.type==='AttributeSelector') return [0,1,0]
  if (node.type==='PseudoClassSelector') {
    if (node.name==='where') return [0,0,0]
    if (['is','not','has','matches'].includes(node.name)) return spec(list(node)[0])
    if (['before','after','first-line','first-letter'].includes(node.name)) return [0,0,1]
    return sum([0,1,0],list(node).reduce((s,n)=>sum(s,spec(n)),[0,0,0]))
  }
  return list(node).reduce((s,n)=>sum(s,spec(n)),[0,0,0])
}
const groups = {
  background: ['background'], border: ['border'], outline:['outline'], margin:['margin'], padding:['padding'], inset:['inset','top','right','bottom','left'],
  font:['font','line-height'], transition:['transition'], animation:['animation'], flex:['flex'], grid:['grid'], gap:['gap','column-gap','row-gap'],
  'place-content':['place-content','align-content','justify-content'],'place-items':['place-items','align-items','justify-items'],'place-self':['place-self','align-self','justify-self'],
  overflow:['overflow'], 'text-decoration':['text-decoration'], 'inline-size':['inline-size','width'], 'block-size':['block-size','height'],
  'min-inline-size':['min-inline-size','min-width'],'min-block-size':['min-block-size','min-height'], 'max-inline-size':['max-inline-size','max-width'],'max-block-size':['max-block-size','max-height'],
}
function property(p) {
  if (p==='border-radius'||p.match(/^border-(?:top|bottom|start|end)-.*-radius$/)) return 'border-radius'
  return Object.entries(groups).find(([,prefixes])=>prefixes.some(x=>p===x||p.startsWith(x+'-')))?.[0]??p
}
function compareProperties(a,b) {
  if(a===b||a==='all'&&!b.startsWith('--')||b==='all'&&!a.startsWith('--'))return true
  return property(a)===property(b) && (a.startsWith(b+'-')||b.startsWith(a+'-')||['border','border-radius','padding','margin','inset','font','gap','inline-size','block-size','min-inline-size','min-block-size','max-inline-size','max-block-size'].includes(property(a)))
}

const inherited = new Set(`
glass|.q-field__control|false|border-start-end-radius|border-radius
glass|.q-field__label::after|false|color|color
glass|.q-item|false|border-end-end-radius|border-radius
glass|.q-item|false|border-end-start-radius|border-radius
glass|.q-item|false|border-radius|border-radius
glass|.q-item|false|min-height|min-height
glass|.q-item|false|padding|padding-inline
glass|.q-toggle__track|false|background|background
glass|.q-toggle__track|false|border-color|border-color
ink|.q-btn|false|background|background
ink|.q-btn|false|border|border
ink|.q-btn|false|box-shadow|box-shadow
ink|.q-btn|false|color|color
ink|.q-carousel__navigation-icon--active|false|color|color
ink|.q-checkbox__bg|false|background|background
ink|.q-field__control|false|background|background
ink|.q-field__control|false|border-end-end-radius|border-radius
ink|.q-field__control|false|border-end-start-radius|border-radius
ink|.q-field__control|false|border-start-end-radius|border-radius
ink|.q-field__control|false|border-start-start-radius|border-radius
ink|.q-field__control|false|box-shadow|box-shadow
ink|.q-field__label|false|color|color
ink|.q-icon|false|color|color
ink|.q-item::before|false|content|content
ink|.q-item|false|border-end-end-radius|border-radius
ink|.q-item|false|border-end-start-radius|border-radius
ink|.q-item|false|border-radius|border-radius
ink|.q-item|false|margin-block-start|margin-block
ink|.q-item|false|margin|margin-block
ink|.q-item|false|min-height|min-height
ink|.q-message-stamp|false|color|color
ink|.q-stepper__line::before|false|background|background
ink|.q-table__container|false|border-block-start|border
ink|.q-toggle__thumb::after|false|background|background
ink|.q-toggle__track|false|background|background
ink|.q-toggle__track|false|border-color|border
ink|.q-toggle__track|false|border-color|border-color
one|.q-item|false|border-end-end-radius|border-radius
one|.q-item|false|border-end-start-radius|border-radius
one|.q-item|false|padding|padding-inline
shadcn|.q-btn|false|border|border-color
shadcn|.q-btn|false|box-shadow|box-shadow
shadcn|.q-field__control|false|border-start-end-radius|border-radius
shadcn|.q-item.q-item--dense|false|min-height|min-height
shadcn|.q-item|false|border-end-end-radius|border-radius
shadcn|.q-item|false|border-end-start-radius|border-radius
shadcn|.q-item|false|border-radius|border-radius
shadcn|.q-item|false|min-height|min-height
shadcn|.q-item|false|padding|padding
shadcn|.q-item|false|padding|padding-block
shadcn|.q-item|false|padding|padding-inline
shadcn|.q-tab-panel|false|padding|padding
shadcn|.q-toggle__track|false|background|background
shadcn|.q-toggle__track|false|border-color|border-color
term|.q-item|false|border-end-end-radius|border-radius
term|.q-item|false|border-end-start-radius|border-radius
term|.q-item|false|border-radius|border-radius
term|.q-table__container|false|border-block-start|border
zen|.q-btn|false|background|background
zen|.q-btn|false|border|border
zen|.q-btn|false|box-shadow|box-shadow
zen|.q-btn|false|color|color
zen|.q-field__control|false|background|background
zen|.q-field__control|false|border-end-end-radius|border-radius
zen|.q-field__control|false|border-end-start-radius|border-radius
zen|.q-field__control|false|border-start-end-radius|border-radius
zen|.q-field__control|false|border-start-start-radius|border-radius
zen|.q-field__control|false|box-shadow|box-shadow
zen|.q-field__label|false|color|color
zen|.q-field__label|false|font-size|font-size
zen|.q-field__native|false|min-height|min-height
zen|.q-item|false|border-end-end-radius|border-radius
zen|.q-item|false|border-end-start-radius|border-radius
zen|.q-item|false|border-radius|border-radius
zen|.q-item|false|border|border
zen|.q-item|false|min-height|min-height
zen|.q-item|false|padding|padding-inline
zen|.q-radio__inner--falsy|false|color|color
zen|.q-rating__icon|false|color|color
zen|.q-tab__indicator|false|color|color
zen|.q-toggle__thumb::after|false|background|background
zen|.q-toggle__track|false|background|background
zen|.q-toggle__track|false|border-color|border
zen|.q-toggle__track|false|border-color|border-color
`.trim().split('\n'))

export function inspectSpecificity(rows, { hookPattern } = {}) {
  const byTarget = new Map()
  const cache = new Map()
  for (const row of rows) {
    if (row.at.some((n) => n.name.endsWith('keyframes') || n.params === 'qds.tokens')) continue
    const declarations = row.declarations.filter(([p]) => !/^--q-(primary|secondary|accent|positive|negative|warning|info)$/.test(p))
    if (!declarations.length) continue
    if (!cache.has(row.selector)) {
      const ast = parse(row.selector, { context: 'selector' })
      const nodes = list(ast)
      const target = nodes.slice(nodes.findLastIndex((n) => n.type === 'Combinator') + 1)
      const hook = generate(fromPlainObject({ type: 'Selector', children: target }))
      cache.set(row.selector, { specificity: spec(ast), hooks: hookPattern ? [...new Set(hook.match(hookPattern) ?? [])] : [hook] })
    }
    const { hooks, specificity } = cache.get(row.selector)
    for (const hook of hooks) {
      if (!byTarget.has(hook)) byTarget.set(hook, { core: [], scoped: [] })
      byTarget.get(hook)[row.owner ? 'scoped' : 'core'].push({ ...row, declarations, specificity })
    }
  }
  const known = new Set()
  const unexpected = new Set()
  for (const [hook, { core, scoped }] of byTarget) for (const c of core) for (const v of scoped) {
    if (v.owner === 'win' || cmp(c.specificity, v.specificity) <= 0) continue
    for (const [cp, cv, important] of c.declarations) for (const [vp, vv, vi] of v.declarations) {
      if (important !== vi || cv === vv || !compareProperties(cp, vp)) continue
      const key = `${v.owner}|${hook}|${important}|${cp}|${vp}`
      if (inherited.has(key)) known.add(key)
      else unexpected.add(`${key} (${c.selector} > ${v.selector})`)
    }
  }
  return { inherited: known.size, unexpected: [...unexpected] }
}
