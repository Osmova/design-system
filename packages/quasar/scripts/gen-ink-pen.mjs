// Draws Ink's pen shapes and icon set (Phosphor Light, slightly wavered); deterministic, `--check` fails on drift.
import { readFile, writeFile } from 'node:fs/promises'
import * as phosphor from 'quasar-extras-svg-icons/phosphor-icons-v2'

const root = new URL('../', import.meta.url)
const TAU = 2 * Math.PI
const round = (value, digits = 1) => Number(value.toFixed(digits))

function noise(seed) {
  const phase = [1, 2, 3].map((i) => Math.abs(Math.sin(seed * 12.9 * i) * 43758.5) % TAU)
  return (t) => Math.sin(t * 2 + phase[0]) * 0.5 + Math.sin(t * 3 + phase[1]) * 0.32 + Math.sin(t * 5 + phase[2]) * 0.18
}

// Closed outline with relative commands; rounding never accumulates.
function outline(points, digits = 1) {
  let x = round(points[0][0], digits), y = round(points[0][1], digits)
  let d = `M${x} ${y}l`
  const steps = []
  for (const point of points.slice(1)) {
    const dx = round(round(point[0], digits) - x, digits), dy = round(round(point[1], digits) - y, digits)
    if (!dx && !dy) continue
    steps.push(`${dx} ${dy}`)
    x = round(x + dx, digits); y = round(y + dy, digits)
  }
  d += steps.join(' ')
  return `${d}z`.replace(/ -/g, '-').replace(/(^|[^\d])0\./g, '$1.')
}

const svg = (width, height, body, extra = '') => `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'${extra}>${body}</svg>`
const stretch = " preserveAspectRatio='none'"
const fill = (d, extra = '') => `<path d='${d}'${extra}/>`

// Rounded square with normals, `inset` from the box edge.
function roundedSquare(size, inset, radius, perCorner = 9) {
  const near = inset + radius, far = size - inset - radius
  return [[far, near, -90], [far, far, 0], [near, far, 90], [near, near, 180]].flatMap(([cx, cy, from]) =>
    Array.from({ length: perCorner + 1 }, (_, i) => {
      const angle = (from + 90 * i / perCorner) * Math.PI / 180
      return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), Math.cos(angle), Math.sin(angle)]
    }))
}

// Pen frame for border-image: the stroke swells and thins, the corners stay clean.
// `foot` weighs down the bottom edge, inwards.
function framePaths({ size, radius, width, swell = 0.45, waver = 0.35, foot = 0, seed }) {
  const points = roundedSquare(size, width / 2 + 0.6, radius)
  const offset = noise(seed), weight = noise(seed + 7)
  const edge = (side) => points.map(([x, y, nx, ny], i) => {
    const t = i / points.length * TAU
    const distance = offset(t) * waver + side * width * (1 + weight(t) * swell) / 2 - (side < 0 ? foot * Math.max(0, ny) ** 3 : 0)
    return [x + nx * distance, y + ny * distance]
  })
  return [outline(edge(1), 2), outline(edge(-1).reverse(), 2)]
}
const frame = (options) => svg(options.size, options.size, fill(framePaths(options).join('')))
const solid = (options) => svg(options.size, options.size, fill(framePaths(options)[0]))

// Frame plus a hatched shadow; the repeating middle is one hatch period wide, so the hatch keeps its phase.
const PERIOD = 72
const HATCH = [[0, 1.1], [5.3, 0.8], [10.1, 1.3], [15.7, 0.9], [20.6, 1.05], [26.3, 0.75], [31, 1.25], [36.4, 0.95], [41.8, 1.15], [46.6, 0.8], [52.1, 1.2], [57.2, 0.9], [62.7, 1], [67.3, 1.2]]
function sheet({ corner, shadow, ...options }) {
  const size = 2 * corner + PERIOD, total = size + shadow
  const inside = (x, y, inset, shift) => {
    const near = inset + options.radius, far = size - near, px = x - shift, py = y - shift
    return Math.hypot(px - Math.min(Math.max(px, near), far), py - Math.min(Math.max(py, near), far)) <= options.radius
  }
  // Each stroke is cut to the shadow here: a url() mask inside the drawing would be rewritten by bundlers.
  const cuts = (at) => {
    const parts = []
    for (let x = Math.max(0, at - total), open = null; x <= Math.min(at, total) + 0.25; x += 0.25) {
      const shaded = x <= Math.min(at, total) && inside(x, at - x, 0.5, shadow) && !inside(x, at - x, 1, 0)
      if (shaded) open ??= x
      else if (open !== null) { parts.push(`M${round(open)} ${round(at - open)}L${round(x)} ${round(at - x)}`); open = null }
    }
    return parts.join('')
  }
  const lines = HATCH.flatMap(([at, weight]) => [0, 1, 2, 3].map((n) => [cuts(at + n * PERIOD), weight]))
    .filter(([d]) => d).map(([d, weight]) => `<path d='${d}' stroke-width='${weight}'/>`).join('')
  return svg(total, total, `<g stroke='{hatch}'>${lines}</g>${fill(framePaths({ ...options, size }).join(''))}`)
}

// A pen line stretched to its box; `calm` lowers the number of swells for short lines.
function line({ length = 600, height = 6, width, seed, ends = 0.45, calm = 0.62, joined = false }) {
  const offset = noise(seed), weight = noise(seed + 3), top = [], bottom = [], steps = 48
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, t = u * TAU * calm
    // `joined` lines meet the next cell at the same height and weight.
    const settle = joined ? Math.sin(Math.PI * u) : 1
    const y = height / 2 + offset(t) * height * 0.11 * settle
    const half = width / 2 * (1 + weight(t * 1.3) * 0.4 * settle) * Math.min(1, ends + Math.min(u, 1 - u) * 9)
    top.push([u * length, y - half]); bottom.unshift([u * length, y + half])
  }
  return svg(length, height, fill(outline([...top, ...bottom], 2)), stretch)
}

// Brush circle drawn in one gesture: loaded start, dry end.
function circle({ size, width, turn, start = -60, seed, stretched = false }) {
  const offset = noise(seed), weight = noise(seed + 4), radius = size / 2 - width - 1, outer = [], inner = [], steps = 72
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, angle = (start + turn * u) * Math.PI / 180
    const r = radius + offset(u * TAU) * size * 0.012 + (u - 0.5) * size * 0.02
    const half = width * (0.5 + 0.32 * weight(u * TAU)) * (u < 0.04 ? 0.5 + u * 12 : 1) * (u > 0.75 ? 1 - (u - 0.75) * 3.1 : 1)
    outer.push([size / 2 + Math.cos(angle) * (r + half), size / 2 + Math.sin(angle) * (r + half)])
    inner.unshift([size / 2 + Math.cos(angle) * (r - half), size / 2 + Math.sin(angle) * (r - half)])
  }
  return svg(size, size, fill(outline([...outer, ...inner], 2)), stretched ? stretch : '')
}

function blot(size, seed) {
  const edge = noise(seed)
  return svg(size, size, fill(outline(Array.from({ length: 48 }, (_, i) => {
    const angle = i / 48 * TAU, r = size / 2 - 1.2 + edge(angle) * size * 0.018
    return [size / 2 + Math.cos(angle) * r, size / 2 + Math.sin(angle) * r]
  }), 2)))
}

// Diluted brush stroke behind a selected row or a chip.
function wash(seed) {
  const width = 400, height = 40, top = noise(seed), bottom = noise(seed + 2), side = noise(seed + 5), points = []
  const shoulder = (u) => Math.abs(u - 0.5) ** 14 * 2 ** 14 * 5
  for (let i = 0; i <= 40; i++) points.push([3 + i / 40 * (width - 6), 2 + top(i / 40 * TAU) * 1.1 + shoulder(i / 40)])
  for (let i = 1; i < 8; i++) points.push([width - 3 + side(i / 8 * 5) * 2.2, 7 + i / 8 * (height - 14)])
  for (let i = 40; i >= 0; i--) points.push([3 + i / 40 * (width - 6), height - 2 + bottom(i / 40 * TAU) * 1.1 - shoulder(i / 40)])
  for (let i = 7; i > 0; i--) points.push([3 + side(i / 8 * 5 + 2) * 2.2, 7 + i / 8 * (height - 14)])
  return svg(width, height, fill(outline(points)), stretch)
}

const waveTops = [0.45, 5.6, 1.1, 5.2, 0.3, 5.7, 0.95, 5.45]
// `{ref}` becomes `url` in Sass: bundlers rewrite a literal reference found in the source.
const grain = (id, frequency, seed, gain, bias) => `<filter id='${id}' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='2' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 ${gain} 0 0 0 ${bias}'/></filter><rect width='260' height='260' filter='{ref}(#${id})'/>`

// Masks take the colour of their box, so one drawing serves every ink; images carry `{ink}` for Sass to fill.
const masks = {
  rule: line({ width: 1.7, seed: 2 }),
  'rule-bold': line({ width: 3.6, seed: 5 }),
  stroke: line({ length: 120, height: 8, width: 3, seed: 12, ends: 0.15, calm: 0.28 }),
  short: line({ length: 40, width: 1.6, seed: 3, ends: 0.7, calm: 0.25 }),
  wave: svg(56, 7, `<path d='M0 3.4${waveTops.map((y, i) => `Q${i * 7 + 3.5} ${y} ${i * 7 + 7} 3.4`).join('')}' fill='none' stroke='#000' stroke-width='1.35' stroke-linecap='round'/>`),
  dash: svg(43, 3, "<path d='M1 1.6l5-.2M10 1.4l6 .2M20 1.6l4.5-.1M29 1.4l5.5.2M38 1.6l2.5-.1' fill='none' stroke='#000' stroke-width='1.1' stroke-linecap='round'/>"),
  box: frame({ size: 26, radius: 4, width: 1.35, swell: 0.4, waver: 0.4, seed: 3 }),
  ring: circle({ size: 40, width: 1.9, turn: 358, seed: 6 }),
  enso: circle({ size: 48, width: 1.8, turn: 352, seed: 3 }),
  loop: circle({ size: 120, width: 1.7, turn: 378, start: -150, seed: 9, stretched: true }),
  blot: blot(48, 5),
  tick: svg(26, 26, fill('M4.2 13.6C6.3 15 8.3 17.4 10 20.6 12.6 13.4 17.4 6.8 24.2 1.6 18 8.6 13.8 15.4 10.9 23.6 10.6 24.4 9.6 24.4 9.2 23.7 7.6 20 5.8 16.8 3.4 14.7 2.7 14 3.4 13.1 4.2 13.6Z')),
  dashmark: svg(26, 26, fill('M4.6 13.4C9.5 11.8 15.6 12.4 21.6 11.7 22.6 11.7 22.7 13 21.8 13.3 16.2 14.6 10.2 14 5 15 4 15 3.8 13.8 4.6 13.4Z')),
  wash: wash(4),
}
// Role patterns: small tiles that stand in for hue.
const tile = (size, body) => svg(size, size, `<g fill-opacity='.42' stroke='{ink}' stroke-opacity='.42'>${body}</g>`)
const images = {
  hatch: tile(18, `<path d='M-1 7L7-1M-1 25L25-1M11 19L19 11' stroke-width='.9'/><path d='M-1 13L13-1M5 19L19 5' stroke-width='1.15'/>`),
  dots: tile(12, `<g stroke='none'><circle cx='2.6' cy='2.8' r='.95'/><circle cx='8.7' cy='2.4' r='.8'/><circle cx='5.5' cy='8.6' r='.9'/><circle cx='11' cy='8.8' r='.75'/></g>`),
  lines: tile(60, `<path d='M0 3Q15 2.5 30 3T60 3M0 13Q15 13.5 30 13T60 13M0 23Q15 22.6 30 23T60 23M0 33Q15 33.4 30 33T60 33M0 43Q15 42.6 30 43T60 43M0 53Q15 53.4 30 53T60 53' fill='none' stroke-width='.9'/><path d='M0 8Q15 8.4 30 8T60 8M0 18Q15 17.6 30 18T60 18M0 28Q15 28.4 30 28T60 28M0 38Q15 37.6 30 38T60 38M0 48Q15 48.4 30 48T60 48M0 58Q15 57.6 30 58T60 58' fill='none' stroke-width='1.1'/>`),
  row: line({ length: 300, width: 1.3, seed: 8, ends: 1, joined: true }),
  frame: frame({ size: 48, radius: 9, width: 1.2, seed: 1 }),
  'frame-bold': frame({ size: 48, radius: 9, width: 1.9, seed: 2 }),
  solid: solid({ size: 48, radius: 9, width: 1.2, seed: 8 }),
  menu: sheet({ corner: 18, radius: 12, width: 1.4, swell: 0.3, seed: 9, shadow: 8 }),
  dialog: sheet({ corner: 26, radius: 19, width: 2.3, swell: 0.3, seed: 5, shadow: 13 }),
}

// Phosphor Light, redrawn: every segment becomes a cubic whose points follow one slow displacement field.
function toCubics(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g), arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 }
  const out = []
  let i = 0, command = '', x = 0, y = 0, sx = 0, sy = 0, handle = null
  // Arc flags may be glued to the next number ("0,01,2"); split them while reading.
  const number = () => Number(tokens[i++])
  const flag = () => {
    const token = tokens[i]
    if (token.length > 1) { tokens[i] = token.slice(1); return Number(token[0]) }
    i++
    return Number(token)
  }
  const segment = (from, to) => out.push(['C', [from[0] + (to[0] - from[0]) / 3, from[1] + (to[1] - from[1]) / 3], [from[0] + (to[0] - from[0]) * 2 / 3, from[1] + (to[1] - from[1]) * 2 / 3], to])
  const straight = (to) => {
    const from = [x, y], parts = Math.max(1, Math.round(Math.hypot(to[0] - x, to[1] - y) / 56))
    for (let n = 0; n < parts; n++) segment([0, 1].map((k) => from[k] + (to[k] - from[k]) * n / parts), [0, 1].map((k) => from[k] + (to[k] - from[k]) * (n + 1) / parts))
    ;[x, y] = to
  }
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) command = tokens[i++]
    const type = command.toUpperCase(), relative = command !== type, ox = relative ? x : 0, oy = relative ? y : 0
    if (!(type in arity)) throw new Error(`Unsupported path command ${command}`)
    const previous = handle
    handle = null
    if (type === 'Z') {
      if (Math.hypot(sx - x, sy - y) > 0.01) straight([sx, sy])
      out.push(['Z']); x = sx; y = sy
    } else if (type === 'M') {
      x = ox + number(); y = oy + number(); sx = x; sy = y
      out.push(['M', [x, y]]); command = relative ? 'l' : 'L'
    } else if (type === 'L') straight([ox + number(), oy + number()])
    else if (type === 'H') straight([ox + number(), y])
    else if (type === 'V') straight([x, oy + number()])
    else if (type === 'C' || type === 'S') {
      const first = type === 'C' ? [ox + number(), oy + number()] : previous ? [2 * x - previous[0], 2 * y - previous[1]] : [x, y]
      const second = [ox + number(), oy + number()], to = [ox + number(), oy + number()]
      out.push(['C', first, second, to]); handle = second; [x, y] = to
    } else if (type === 'Q') {
      const control = [ox + number(), oy + number()], to = [ox + number(), oy + number()]
      out.push(['C', [x + (control[0] - x) * 2 / 3, y + (control[1] - y) * 2 / 3], [to[0] + (control[0] - to[0]) * 2 / 3, to[1] + (control[1] - to[1]) * 2 / 3], to]); [x, y] = to
    } else {
      let rx = Math.abs(number()), ry = Math.abs(number())
      const tilt = number() * Math.PI / 180, large = flag(), sweep = flag(), to = [ox + number(), oy + number()]
      const cos = Math.cos(tilt), sin = Math.sin(tilt), hx = (x - to[0]) / 2, hy = (y - to[1]) / 2
      const px = cos * hx + sin * hy, py = -sin * hx + cos * hy, scale = Math.sqrt(Math.max(1, px * px / (rx * rx) + py * py / (ry * ry)))
      rx *= scale; ry *= scale
      const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px) / (rx * rx * py * py + ry * ry * px * px || 1)))
      const cxp = k * rx * py / ry, cyp = -k * ry * px / rx, cx = cos * cxp - sin * cyp + (x + to[0]) / 2, cy = sin * cxp + cos * cyp + (y + to[1]) / 2
      const from = Math.atan2((py - cyp) / ry, (px - cxp) / rx)
      let span = Math.atan2((-py - cyp) / ry, (-px - cxp) / rx) - from
      if (sweep && span < 0) span += TAU
      if (!sweep && span > 0) span -= TAU
      const parts = Math.max(1, Math.ceil(Math.abs(span) / (Math.PI / 2) - 1e-6)), step = span / parts, reach = 4 / 3 * Math.tan(step / 4)
      const at = (ux, uy) => [cx + rx * ux * cos - ry * uy * sin, cy + rx * ux * sin + ry * uy * cos]
      for (let n = 0; n < parts; n++) {
        const a = from + n * step, b = a + step
        out.push(['C', at(Math.cos(a) - reach * Math.sin(a), Math.sin(a) + reach * Math.cos(a)), at(Math.cos(b) + reach * Math.sin(b), Math.sin(b) - reach * Math.cos(b)), n === parts - 1 ? to : at(Math.cos(b), Math.sin(b))])
      }
      ;[x, y] = to
    }
  }
  return out
}

function redraw(definition, name) {
  const [body, viewBox] = definition.split('|'), phase = name.length * 1.7
  const move = ([x, y]) => [
    round(x + 2.5 * Math.sin(y / 31 + phase) + 1.5 * Math.sin(x / 13 + y / 17 + phase)),
    round(y + 2.5 * Math.sin(x / 34 + phase * 2) + 1.5 * Math.sin(y / 14 - x / 19 + phase)),
  ]
  const paths = body.split('&&').map((part) => {
    const [d, ...style] = part.split('@@')
    const drawn = toCubics(d).map(([type, ...points]) => type + points.map((point) => move(point).join(' ')).join(' ')).join('').replace(/ -/g, '-')
    return [drawn, ...style].join('@@')
  })
  return viewBox ? `${paths.join('&&')}|${viewBox}` : `${paths.join('&&')}|0 0 256 256`
}

const source = await readFile(new URL('src/icons/quasar-icon-set.ts', root), 'utf8')
const section = (pattern) => {
  const found = source.match(pattern)
  if (!found) throw new Error(`src/icons/quasar-icon-set.ts no longer matches ${pattern}; update the ink generator`)
  return found
}
const names = section(/^import \{([^}]+)\} from/m)[1].split(',').map((name) => name.trim()).filter(Boolean)
const constants = names.map((name) => {
  const light = name.endsWith('Bold') ? name : `${name}Light`
  if (!phosphor[light]) throw new Error(`Phosphor has no ${light}`)
  return `const ${name} = '${redraw(phosphor[light], name)}'`
})
for (const marker of [/\bOdsIconSet\b/, /'ods-phosphor'/, /\nexport default .*\n?$/]) section(marker)
const map = section(/^const odsIconSet[\s\S]*$/m)[0].replaceAll('odsIconSet', 'odsInkIconSet').replace('OdsIconSet', 'OdsInkIconSet').replace(/\nexport default .*\n?$/, '\n').replace("'ods-phosphor'", "'ods-ink'").replace(/^\s*\/\/.*\n/gm, '')
const iconFile = `/** Generated by scripts/gen-ink-pen.mjs from Phosphor Light (MIT, Copyright (c) 2020-2021 Phosphor Icons), redrawn with a pen waver; notice in INK-ICONS-NOTICE.md. Do not edit. */\n\n${constants.join('\n')}\n\n${map}`

const encode = (markup) => markup.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23')
const entries = (shapes) => Object.entries(shapes).map(([name, markup]) => `  ${name}: "${encode(markup)}",`).join('\n')
const penFile = `// Generated by scripts/gen-ink-pen.mjs; do not edit.
$masks: (
${entries(masks)}
);
$images: (
${entries(Object.fromEntries(Object.entries(images).map(([name, markup]) => [name, markup.replace(/<svg /, "<svg fill='{ink}' ")])))}
);
$grain: "${encode(svg(260, 260, grain('g', '.75', 4, '.16', '-.067') + grain('h', '.012 .22', 9, '.1', '-.046')))}";
$grain-dark: "${encode(svg(260, 260, grain('g', '.75', 4, '.1', '-.042') + grain('h', '.012 .22', 9, '.045', '-.021')))}";
`

// The core skin for Nuxt UI: the same drawings, coloured from core's own ink tokens. Status signs exist only there.
const strokes = (d) => svg(26, 26, `<path d='${d}' fill='none' stroke='#000' stroke-width='3' stroke-linecap='round'/>`)
const signs = {
  cross: strokes('M5.4 5.8Q12.6 12 20.6 20.9M20.4 5.1Q13.4 12.4 5.8 20.6'),
  bang: strokes('M13.3 3.4Q12.6 9.4 13 15.8M13 22.2l.1.1'),
  note: strokes('M13 3.9l.1.1M10.2 11.2Q12 10.8 13.4 10.6 12.8 16 13.1 22'),
}
const core = new URL('../core/', root)
const inks = JSON.parse(await readFile(new URL('tokens/variants/ink.tokens.json', core), 'utf8')).ink.inks
const mix = (a, b, share) => `#${[1, 3, 5].map((at) => Math.round(parseInt(a.slice(at, at + 2), 16) * share + parseInt(b.slice(at, at + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')}`
const uri = (markup) => `url("data:image/svg+xml,${encode(markup)}")`
// An open or chosen button rests on a bold line; on a filled one the line is paper, inside the fill.
images['frame-held'] = frame({ size: 48, radius: 9, width: 1.2, foot: 2, seed: 1 })
images['line-held'] = svg(48, 48, fill('M8 42.6C14 41.4 34 41.3 40 42.3 40.8 42.5 40.8 43.2 40 43.4 34 44 14 44.2 8 43.7 7.3 43.5 7.3 42.8 8 42.6z'))
const drawn = (name, ink, hatch) => uri(images[name].replace(/<svg /, `<svg fill='${ink}' `).replace('{hatch}', hatch))
const block = (selector, values, indent = '  ') => `${indent}:where(${selector}) {\n${Object.entries(values).map(([name, value]) => `${indent}  --_ods-ink-${name}: ${value};`).join('\n')}\n${indent}}`
const palettes = ['light', 'dark'].flatMap((scheme) => Object.entries(inks).map(([name, schemes]) => {
  const [ink, paper, sheetColor, danger] = ['ink', 'paper', 'sheet', 'danger'].map((key) => schemes[scheme][key].$value ?? schemes[scheme][key])
  const dark = scheme === 'dark'
  return [`[data-ods-variant=ink]${name === 'charcoal' ? '' : `[data-ods-ink=${name}]`}${dark ? '[data-ods-scheme=dark]' : ''}`, {
    'wash-strong': mix(ink, dark ? sheetColor : paper, dark ? 0.19 : 0.13),
    shade: dark ? mix('#000000', paper, 0.45) : mix(ink, paper, 0.1),
    // A shadow stays darker than the sheet; a pressed fill moves away from it.
    'shade-strong': dark ? mix('#000000', paper, 0.7) : mix(ink, paper, 0.18),
    press: dark ? mix(ink, sheetColor, 0.27) : mix(ink, paper, 0.18),
    'red-soft': mix(danger, sheetColor, 0.06),
    'red-wash': mix(danger, sheetColor, 0.13),
    'red-strong': mix(danger, sheetColor, 0.18),
    frame: drawn('frame', ink),
    'frame-bold': drawn('frame-bold', ink),
    'frame-held': drawn('frame-held', ink),
    'line-held': drawn('line-held', paper),
    // Empty margin: a repeated slice samples its opposite edge.
    sheet: drawn('menu', ink, mix(ink, paper, 0.3)).replace("width='116' height='116' viewBox='0 0 116 116'", "width='120' height='120' viewBox='-2 -2 120 120'"),
    ...(name === 'charcoal' && { 'frame-red': drawn('frame', danger), 'frame-red-bold': drawn('frame-bold', danger), 'frame-red-held': drawn('frame-held', danger) }),
  }]
}))
const maskNames = ['rule', 'rule-bold', 'stroke', 'short', 'wave', 'dash', 'box', 'ring', 'enso', 'blot', 'tick', 'dashmark', 'wash']
const plain = (markup) => markup.replaceAll('{ink}', '#000')
const skinFile = `/* Generated by packages/quasar/scripts/gen-ink-pen.mjs (pnpm icons:ink); do not edit. */
@layer theme {
${block('[data-ods-variant=ink]', Object.fromEntries([
  ['on', '""'],
  ...maskNames.map((name) => [name, uri(masks[name])]),
  ...['hatch', 'dots', 'lines'].map((name) => [name, uri(plain(images[name]))]),
  ...Object.entries(signs).map(([name, markup]) => [name, uri(markup)]),
]))}
${palettes.map(([selector, values]) => block(selector, values)).join('\n')}
  @media (forced-colors: active) {
${block('[data-ods-variant=ink]', Object.fromEntries(['on', 'frame', 'frame-bold', 'frame-held', 'line-held', 'sheet', 'frame-red', 'frame-red-bold', 'frame-red-held'].map((name) => [name, 'none'])), '    ')}
  }
}
`

let stale = false
for (const [path, content] of [['src/css/variants/ink/_pen.scss', penFile], ['src/icons/ink-icon-set.ts', iconFile], ['../core/nuxt-ui/skins/ink-pen.css', skinFile]]) {
  const url = new URL(path, root)
  if (!process.argv.includes('--check')) { await writeFile(url, content); console.log(`${path}: ${content.length} bytes`); continue }
  if (await readFile(url, 'utf8').catch(() => '') !== content) { stale = true; console.error(`${path} is stale; run pnpm icons:ink`) }
}
if (stale) process.exitCode = 1
