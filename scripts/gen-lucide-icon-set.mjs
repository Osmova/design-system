import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const input = path.join(root, 'node_modules/lucide-static/icon-nodes.json')
const output = path.join(root, 'src/icons/lucide-icon-set.ts')

const icons = {
  arrowDown: 'arrow-down', arrowLeft: 'arrow-left', arrowRight: 'arrow-right', arrowUp: 'arrow-up',
  rotateCw: 'rotate-cw', rotateCcw: 'rotate-ccw', chevronDown: 'chevron-down', chevronLeft: 'chevron-left',
  chevronRight: 'chevron-right', chevronsLeft: 'chevrons-left', chevronsRight: 'chevrons-right',
  circleCheck: 'circle-check', check: 'check', pencil: 'pencil', exclamationMark: 'exclamation-mark',
  squareCheck: 'square-check', circleX: 'circle-x', x: 'x', warning: 'triangle-exclamation-point', info: 'info',
  plus: 'plus', palette: 'palette', sliders: 'sliders-horizontal', dot: 'dot', pipette: 'pipette', star: 'star',
  chevronUp: 'chevron-up', cloudUpload: 'cloud-upload', trash: 'trash', list: 'list', listOrdered: 'list-ordered',
  letterB: 'letter-b', italic: 'italic', underline: 'underline', strikethrough: 'strikethrough',
  subscript: 'subscript', superscript: 'superscript', listIndentIncrease: 'list-indent-increase',
  listIndentDecrease: 'list-indent-decrease', link: 'link', maximize: 'maximize', quote: 'quote',
  textAlignStart: 'text-align-start', textAlignEnd: 'text-align-end', textAlignCenter: 'text-align-center',
  textAlignJustify: 'text-align-justify', code: 'code', type: 'type', minus: 'minus', printer: 'printer',
  calendar: 'calendar', clock: 'clock', minimize: 'minimize', expand: 'expand', pin: 'pin',
}

// Quasar's standard icon-set keys map to the same glyph choices as qdsIconSet.
const groups = {
  type: { positive: 'circleCheck', negative: 'warning', info: 'info', warning: 'warning' },
  arrow: { up: 'arrowUp', right: 'arrowRight', down: 'arrowDown', left: 'arrowLeft', dropdown: 'chevronDown' },
  chevron: { left: 'chevronLeft', right: 'chevronRight' },
  colorPicker: { spectrum: 'pipette', tune: 'sliders', palette: 'palette' },
  pullToRefresh: { icon: 'rotateCw' },
  carousel: { left: 'chevronLeft', right: 'chevronRight', up: 'chevronUp', down: 'chevronDown', navigationIcon: 'dot' },
  chip: { remove: 'x', selected: 'check' },
  datetime: { arrowLeft: 'chevronLeft', arrowRight: 'chevronRight', now: 'clock', today: 'calendar' },
  editor: {
    bold: 'letterB', italic: 'italic', strikethrough: 'strikethrough', underline: 'underline',
    unorderedList: 'list', orderedList: 'listOrdered', subscript: 'subscript', superscript: 'superscript',
    hyperlink: 'link', toggleFullscreen: 'maximize', quote: 'quote', left: 'textAlignStart',
    center: 'textAlignCenter', right: 'textAlignEnd', justify: 'textAlignJustify', print: 'printer',
    outdent: 'listIndentDecrease', indent: 'listIndentIncrease', removeFormat: 'x', formatting: 'type',
    fontSize: 'type', align: 'textAlignStart', hr: 'minus', undo: 'rotateCcw', redo: 'rotateCw',
    heading: 'type', code: 'code', size: 'type', font: 'type', viewSource: 'code',
  },
  expansionItem: { icon: 'chevronDown', denseIcon: 'chevronDown' },
  fab: { icon: 'plus', activeIcon: 'x' },
  field: { clear: 'x', error: 'warning' },
  pagination: { first: 'chevronsLeft', prev: 'chevronLeft', next: 'chevronRight', last: 'chevronsRight' },
  rating: { icon: 'star' },
  stepper: { done: 'check', active: 'pencil', error: 'exclamationMark' },
  tabs: { left: 'chevronLeft', right: 'chevronRight', up: 'chevronUp', down: 'chevronDown' },
  table: { arrowUp: 'arrowUp', warning: 'warning', firstPage: 'chevronsLeft', prevPage: 'chevronLeft', nextPage: 'chevronRight', lastPage: 'chevronsRight' },
  tree: { icon: 'chevronRight' },
  uploader: { done: 'check', clear: 'x', add: 'plus', upload: 'cloudUpload', removeQueue: 'trash', removeUploaded: 'squareCheck' },
  qds: {
    close: 'x', minimize: 'minus', fullscreen: 'expand', pinned: 'pin',
    embedded: { on: 'minimize', off: 'maximize' }, maximize: { on: 'maximize', off: 'minimize' },
  },
}

const stroke = 'fill:none;stroke:currentColor;stroke-width:var(--qds-icon-stroke-width,2);stroke-linecap:round;stroke-linejoin:round'
const STYLE = '__STYLE__'
const formatNumber = (value) => String(Number(value))

function toPath(tag, attrs) {
  if (tag === 'path') return attrs.d
  if (tag === 'line') return `M${formatNumber(attrs.x1)} ${formatNumber(attrs.y1)}L${formatNumber(attrs.x2)} ${formatNumber(attrs.y2)}`
  if (tag === 'polyline' || tag === 'polygon') {
    const points = attrs.points.trim().split(/[\s,]+/).map(Number)
    if (points.length < 4 || points.length % 2 !== 0 || points.some((value) => !Number.isFinite(value))) {
      throw new Error(`Invalid ${tag} points: ${attrs.points}`)
    }
    const pairs = []
    for (let index = 0; index < points.length; index += 2) pairs.push(`${formatNumber(points[index])} ${formatNumber(points[index + 1])}`)
    return `M${pairs.join('L')}${tag === 'polygon' ? 'Z' : ''}`
  }
  if (tag === 'circle') {
    const cx = Number(attrs.cx), cy = Number(attrs.cy), radius = Number(attrs.r)
    return `M${formatNumber(cx - radius)} ${formatNumber(cy)}a${formatNumber(radius)} ${formatNumber(radius)} 0 1 0 ${formatNumber(2 * radius)} 0a${formatNumber(radius)} ${formatNumber(radius)} 0 1 0 ${formatNumber(-2 * radius)} 0`
  }
  if (tag === 'ellipse') {
    const cx = Number(attrs.cx), cy = Number(attrs.cy), rx = Number(attrs.rx), ry = Number(attrs.ry)
    return `M${formatNumber(cx - rx)} ${formatNumber(cy)}a${formatNumber(rx)} ${formatNumber(ry)} 0 1 0 ${formatNumber(2 * rx)} 0a${formatNumber(rx)} ${formatNumber(ry)} 0 1 0 ${formatNumber(-2 * rx)} 0`
  }
  if (tag === 'rect') {
    const x = Number(attrs.x ?? 0), y = Number(attrs.y ?? 0), width = Number(attrs.width), height = Number(attrs.height)
    const radius = Number(attrs.rx ?? attrs.ry ?? 0)
    if (!radius) return `M${formatNumber(x)} ${formatNumber(y)}h${formatNumber(width)}v${formatNumber(height)}h${formatNumber(-width)}Z`
    return `M${formatNumber(x + radius)} ${formatNumber(y)}h${formatNumber(width - 2 * radius)}a${formatNumber(radius)} ${formatNumber(radius)} 0 0 1 ${formatNumber(radius)} ${formatNumber(radius)}v${formatNumber(height - 2 * radius)}a${formatNumber(radius)} ${formatNumber(radius)} 0 0 1 ${formatNumber(-radius)} ${formatNumber(radius)}h${formatNumber(-(width - 2 * radius))}a${formatNumber(radius)} ${formatNumber(radius)} 0 0 1 ${formatNumber(-radius)} ${formatNumber(-radius)}v${formatNumber(-(height - 2 * radius))}a${formatNumber(radius)} ${formatNumber(radius)} 0 0 1 ${formatNumber(radius)} ${formatNumber(-radius)}Z`
  }
  throw new Error(`Unsupported Lucide SVG node: ${tag}`)
}

const nodeData = JSON.parse(await readFile(input, 'utf8'))
const glyphPaths = new Map()
for (const [key, name] of Object.entries(icons)) {
  const nodes = nodeData[name]
  if (!nodes) throw new Error(`Lucide icon not found: ${name} (used by ${key})`)
  glyphPaths.set(key, nodes.map(([tag, attrs]) => {
    const d = toPath(tag, attrs)
    if (!d) throw new Error(`Empty path for ${name}`)
    return `${d}@@${STYLE}`
  }).join('&&') + '|0 0 24 24')
}

const glyph = (group, key, icon) => {
  if (!glyphPaths.has(icon)) throw new Error(`Missing Lucide glyph mapping: ${group}.${key} -> ${icon}`)
  return glyphPaths.get(icon)
}
const iconSet = { name: 'qds-lucide' }
for (const [group, entries] of Object.entries(groups)) {
  iconSet[group] = Object.fromEntries(Object.entries(entries).map(([key, icon]) => [key, typeof icon === 'string'
    ? glyph(group, key, icon)
    : Object.fromEntries(Object.entries(icon).map(([side, name]) => [side, glyph(group, `${key}.${side}`, name)]))]))
}
const body = JSON.stringify(iconSet, null, 2).replace(/"([^"]*__STYLE__[^"]*)"/g, (_, value) => `\`${value.replaceAll(STYLE, '${s}')}\``)
const source = `/** @license lucide-static v1.81.0 (ISC); Feather-derived icons include Feather MIT attribution in LUCIDE-NOTICE.md. */\n\nconst s = '${stroke}'\n\nconst qdsLucideIconSet = ${body} as const\n\nexport type QdsLucideIconSet = typeof qdsLucideIconSet\nexport { qdsLucideIconSet }\nexport default qdsLucideIconSet\n`

if (process.argv.includes('--check')) {
  const current = await readFile(output, 'utf8').catch(() => '')
  if (current !== source) {
    console.error('src/icons/lucide-icon-set.ts is out of date; run pnpm icons:lucide')
    process.exitCode = 1
  }
} else {
  await writeFile(output, source)
  console.log(`Generated ${path.relative(root, output)} (${Object.keys(icons).length} glyph names, ${Object.keys(groups).length} groups)`)
}
