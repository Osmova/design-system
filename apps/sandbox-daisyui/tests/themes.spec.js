import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'
import { PALETTE_ATTRS, VARIANTS, paletteCases, scanPalettes } from './cases.mjs'

const require = createRequire(import.meta.url)
const SCHEMES = ['light', 'dark']
const ROLES = ['primary', 'secondary', 'accent', 'neutral', 'info', 'success', 'warning', 'error']
const NONE = new Set(['ink'])
const report = {}

const cdnFiles = {
  'tokens.css': require.resolve('@osmova/design-system/css'),
  'cdn.css': require.resolve('@osmova/design-system/daisyui/cdn.css'),
  'daisyui.css': require.resolve('daisyui/daisyui.css'),
  'themes.css': require.resolve('daisyui/themes.css'),
}
const STYLES = ['outline', 'ghost', 'link']
// Measured failures no token pairing removes; key: case/scheme.
const EXCEPTIONS = {}

const tokenCss = readFileSync(cdnFiles['tokens.css'], 'utf8')
const CASES = paletteCases(scanPalettes(tokenCss))

const colorTokens = [...readFileSync(require.resolve('@osmova/design-system/tailwind'), 'utf8').matchAll(/--color-ods-[\w-]+: var\((--ods-[\w-]+)\)/g)].map((m) => m[1])

// In-page helpers: WCAG contrast of colours composited through a 1x1 canvas.
function installHelpers() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const over = (color, backdrop) => {
    ctx.globalCompositeOperation = 'copy'
    ctx.fillStyle = `rgb(${backdrop.join(',')})`
    ctx.fillRect(0, 0, 1, 1)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#0000'
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)]
  }
  const lum = (rgb) => {
    const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  const probe = (css, prop) => {
    const el = document.createElement('div')
    el.style.cssText = `position:absolute;visibility:hidden;width:1rem;${css}`
    document.body.append(el)
    const value = prop === 'height' ? el.getBoundingClientRect().height : getComputedStyle(el)[prop]
    el.remove()
    return value
  }
  const canvasBase = () => (document.documentElement.getAttribute('data-ods-scheme') === 'dark' ? [0, 0, 0] : [255, 255, 255])
  const page = () => over(getComputedStyle(document.documentElement).backgroundColor, canvasBase())
  const base100 = () => over(probe('background-color:var(--color-base-100)', 'backgroundColor'), canvasBase())
  window.ods = { over, contrast, probe, canvasBase, page, base100 }
}

test.beforeEach(async ({ page }) => { await page.addInitScript(installHelpers) })

// Runs in the page: switches attributes only, then measures the computed result.
async function measure(page, variant, scheme, attrs = {}) {
  return page.evaluate(([variant, scheme, roles, attrs, paletteAttrs]) => {
    const html = document.documentElement
    if (!document.getElementById('settled')) document.head.append(Object.assign(document.createElement('style'), { id: 'settled', textContent: '*,*::before,*::after{transition:none!important;animation:none!important}' }))
    html.setAttribute('data-ods-variant', variant)
    html.setAttribute('data-ods-scheme', scheme)
    for (const name of paletteAttrs) html.removeAttribute(name)
    for (const [name, value] of Object.entries(attrs)) html.setAttribute(name, value)
    const { over, contrast, probe } = window.ods
    const style = (el) => getComputedStyle(el)
    const byId = (id) => document.getElementById(id)
    const canvasBase = window.ods.canvasBase()
    const page = window.ods.page()
    const out = { colorScheme: style(html).colorScheme, roles: {}, base: {} }
    for (const role of roles) {
      const btn = byId(`btn-${role}`)
      if (!btn) continue
      const bg = over(style(btn).backgroundColor, page)
      const fg = over(style(btn).color, bg)
      out.roles[role] = { bg, fg, contrast: contrast(bg, fg),
        mapped: style(btn).backgroundColor === probe(`background-color:var(--color-${role})`, 'backgroundColor') && style(btn).color === probe(`color:var(--color-${role}-content)`, 'color') }
    }
    const content = over(probe('color:var(--color-base-content)', 'color'), page)
    for (const level of ['100', '200', '300']) {
      const bg = over(probe(`background-color:var(--color-base-${level})`, 'backgroundColor'), canvasBase)
      out.base[level] = { bg, contrast: contrast(bg, over(probe('color:var(--color-base-content)', 'color'), bg)) }
    }
    out.base.content = content
    const md = probe('height:var(--ods-control-size-md)', 'height')
    const radius = (name) => probe(`border-top-left-radius:var(--ods-radius-${name})`, 'borderTopLeftRadius')
    out.size = { md, btn: byId('btn-base')?.getBoundingClientRect().height, input: byId('input')?.getBoundingClientRect().height, select: byId('select')?.getBoundingClientRect().height }
    out.radius = {
      field: radius('field'), box: radius('box'), selector: radius('selector'),
      btn: byId('btn-base') && style(byId('btn-base')).borderTopLeftRadius,
      input: byId('input') && style(byId('input')).borderTopLeftRadius,
      card: byId('card') && style(byId('card')).borderTopLeftRadius,
      checkbox: byId('checkbox') && style(byId('checkbox')).borderTopLeftRadius,
    }
    out.border = { token: probe('border-top:var(--ods-border-width-control) solid', 'borderTopWidth'), btn: byId('btn-base') && style(byId('btn-base')).borderTopWidth }
    out.boundary = { btnBg: byId('btn-base') && over(style(byId('btn-base')).backgroundColor, page), page }
    const tw = byId('tw-utilities')
    if (tw) out.tailwind = {
      bg: style(tw).backgroundColor === probe('background-color:var(--ods-color-primary)', 'backgroundColor'),
      fg: style(tw).color === probe('color:var(--ods-text-on-primary)', 'color'),
      height: Math.abs(tw.getBoundingClientRect().height - md) <= 0.5,
      radius: style(tw).borderTopLeftRadius === radius('field'),
    }
    const order = (el) => el && Number(style(el).order)
    out.customVariants = { app: order(byId('tw-variant')), portal: order(byId('portal')), portalUnderBody: byId('portal')?.parentElement === document.body }
    out.scheme = {
      app: byId('tw-scheme') && style(byId('tw-scheme')).textIndent,
      portal: byId('portal') && style(byId('portal')).textIndent,
      dark: byId('tw-scheme') && style(byId('tw-scheme')).letterSpacing,
      portalDark: byId('portal') && style(byId('portal')).letterSpacing,
    }
    out.font = {
      body: style(document.body).fontFamily, token: probe('font-family:var(--ods-font-family)', 'fontFamily'),
      code: byId('code') && style(byId('code')).fontFamily, mono: probe('font-family:var(--ods-font-family-mono)', 'fontFamily'),
    }
    return out
  }, [variant, scheme, ROLES, attrs, PALETTE_ATTRS])
}

function themeGate(m) {
  const failures = []
  for (const [role, r] of Object.entries(m.roles)) {
    if (r.contrast < 4.5) failures.push(`${role} contrast ${r.contrast.toFixed(2)}`)
    if (!r.mapped) failures.push(`${role} does not read the ods theme`)
  }
  for (const [level, b] of Object.entries(m.base)) if (b.contrast !== undefined && b.contrast < 4.5) failures.push(`base-${level} contrast ${b.contrast.toFixed(2)}`)
  if (Object.keys(m.roles).length !== ROLES.length) failures.push(`${ROLES.length - Object.keys(m.roles).length} role buttons missing`)
  for (const key of ['btn', 'input', 'select']) {
    if (m.size[key] === undefined) failures.push(`#${key === 'btn' ? 'btn-base' : key} missing`)
    else if (Math.abs(m.size[key] - m.size.md) > 0.5) failures.push(`${key} height ${m.size[key]} != ${m.size.md}`)
  }
  for (const [key, token] of [['btn', 'field'], ['input', 'field'], ['card', 'box'], ['checkbox', 'selector']]) {
    if (!m.radius[key]) failures.push(`#${key === 'btn' ? 'btn-base' : key} missing`)
    else if (m.radius[key] !== m.radius[token]) failures.push(`${key} radius ${m.radius[key]} != ${m.radius[token]}`)
  }
  if (!m.border.btn) failures.push('#btn-base border missing')
  else if (m.border.btn !== m.border.token) failures.push(`btn border ${m.border.btn} != ${m.border.token}`)
  return failures
}

// Real pointer and keyboard states, so daisyUI's own hover, active and focus-visible rules apply.
async function measureStates(page) {
  const failures = []
  if (!(await page.evaluate(() => matchMedia('(hover: hover)').matches))) failures.push('hover media query does not match')
  const statics = await page.evaluate(([roles, styles]) => {
    const { over, contrast } = window.ods
    const base = window.ods.base100()
    const page = window.ods.page()
    const out = { missing: [], text: {}, focus: {} }
    for (const role of roles) {
      const el = document.getElementById(`btn-${role}`)
      if (el && !el.classList.contains(`btn-${role}`)) out.missing.push(`#btn-${role} class btn-${role}`)
    }
    for (const kind of styles) for (const role of roles) {
      const el = document.getElementById(`${kind}-${role}`)
      if (!el) { out.missing.push(`#${kind}-${role}`); continue }
      for (const cls of [`btn-${role}`, `btn-${kind}`]) if (!el.classList.contains(cls)) out.missing.push(`#${kind}-${role} class ${cls}`)
      out.text[`${kind} ${role}`] = contrast(over(getComputedStyle(el).color, base), base)
    }
    return out
  }, [ROLES, STYLES])
  failures.push(...statics.missing.map((id) => `${id} missing`))
  for (const [name, ratio] of Object.entries(statics.text)) if (ratio < 4.5) failures.push(`${name} text on base-100 ${ratio.toFixed(2)}`)
  for (const role of ROLES) {
    const id = `#btn-${role}`
    if (!(await page.locator(id).count())) continue
    await page.keyboard.press('Shift')
    const focus = await page.evaluate((id) => {
      const el = document.querySelector(id)
      el.focus()
      const s = getComputedStyle(el)
      const out = { visible: el.matches(':focus-visible'), width: s.outlineWidth, ratio: window.ods.contrast(window.ods.over(s.outlineColor, window.ods.page()), window.ods.page()) }
      el.blur()
      return out
    }, id)
    if (!focus.visible || focus.width !== '2px') failures.push(`${role} focus-visible outline not applied`)
    else if (focus.ratio < 3) failures.push(`${role} focus outline on page ${focus.ratio.toFixed(2)}`)
    await page.hover(id)
    const hover = await filled(page, id, ':hover')
    await page.mouse.down()
    const active = await filled(page, id, ':active')
    await page.mouse.up()
    await page.mouse.move(0, 0)
    for (const [state, r] of [['hover', hover], ['active', active]]) {
      if (!r.matches) failures.push(`${role} ${state} not applied`)
      else if (r.ratio < 4.5) failures.push(`${role} ${state} text ${r.ratio.toFixed(2)}`)
    }
  }
  return failures
}

function filled(page, id, state) {
  return page.evaluate(([id, state]) => {
    const el = document.querySelector(id)
    const s = getComputedStyle(el)
    const bg = window.ods.over(s.backgroundColor, window.ods.page())
    return { matches: el.matches(state), ratio: window.ods.contrast(window.ods.over(s.color, bg), bg) }
  }, [id, state])
}

const distinct = (colors) => new Set(colors.map((c) => c.join(','))).size

function record(path, key, m, failures) {
  report[path] ??= {}
  report[path][key] = {
    failures,
    distinctRoleFills: distinct(['primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error'].map((r) => m.roles[r].bg)),
    distinctBaseLevels: distinct(['100', '200', '300'].map((l) => m.base[l].bg)),
    neutralButtonOnPage: m.boundary.btnBg.join(',') === m.boundary.page.join(',') ? 'same fill' : 'distinct fill',
  }
}

test.afterAll(() => {
  mkdirSync('test-results', { recursive: true })
  let previous = {}
  try { previous = JSON.parse(readFileSync('test-results/theme-report.json', 'utf8')) } catch {}
  writeFileSync('test-results/theme-report.json', `${JSON.stringify({ ...previous, ...report }, null, 2)}\n`)
})

// The plugin's shadcn override is in effect when the error role no longer resolves to fg-negative.
const overridden = (page) => page.evaluate(() => {
  const { probe } = window.ods
  return probe('background-color:var(--color-error)', 'backgroundColor') !== probe('background-color:var(--ods-fg-negative)', 'backgroundColor')
})

test('the gate runs every palette the compiled token CSS declares, quoted or not', async ({ page }) => {
  const declared = await page.evaluate(([css, attrs]) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    const values = Object.fromEntries(attrs.map((a) => [a, new Set()]))
    const walk = (rules) => {
      for (const rule of rules) {
        for (const m of (rule.selectorText ?? '').matchAll(/\[([\w-]+)="([^"]*)"\]/g)) values[m[1]]?.add(m[2])
        if (rule.cssRules) walk(rule.cssRules)
      }
    }
    walk(sheet.cssRules)
    return Object.fromEntries(attrs.map((a) => [a, [...values[a]].sort()]))
  }, [tokenCss, PALETTE_ATTRS])
  expect(CASES.map((c) => c.label)).toEqual(paletteCases(declared).map((c) => c.label))
  expect(Object.values(declared).every((v) => v.length)).toBe(true)
})

const expectedStates = Object.fromEntries(CASES.flatMap((c) => SCHEMES.map((s) => [`${c.label}/${s}`, EXCEPTIONS[`${c.label}/${s}`]?.states ?? []])))

for (const [path, url] of [['plugin', '/index.html'], ['plugin-reverse', '/reverse.html']]) {
  test(`${path} path: the ods theme on 8 variants and every palette x 2 schemes, switched by attributes only`, async ({ page }) => {
    await page.goto(url)
    let checks = 0
    const states = {}
    for (const { variant, attrs, label } of CASES) {
      for (const scheme of SCHEMES) {
        const key = `${label}/${scheme}`
        const m = await measure(page, variant, scheme, attrs)
        const failures = themeGate(m)
        record(path, key, m, failures)
        states[key] = report[path][key].states = await measureStates(page)
        expect.soft(m.colorScheme, key).toBe(scheme)
        expect.soft(Object.keys(m.roles)).toHaveLength(8)
        if (!NONE.has(variant)) expect.soft(failures, key).toEqual(EXCEPTIONS[key]?.gate ?? [])
        else expect.soft(report[path][key], `${key}: the collapse behind the none exception`).toMatchObject({ failures: [], distinctRoleFills: 2, distinctBaseLevels: 1, neutralButtonOnPage: 'same fill' })
        expect.soft(m.tailwind, key).toEqual({ bg: true, fg: true, height: true, radius: true })
        expect.soft(m.customVariants, key).toEqual({ app: VARIANTS.indexOf(variant) + 1, portal: VARIANTS.indexOf(variant) + 1, portalUnderBody: true })
        expect.soft(m.scheme, key).toEqual(scheme === 'dark'
          ? { app: '1px', portal: '1px', dark: '3px', portalDark: '3px' }
          : { app: '2px', portal: '2px', dark: 'normal', portalDark: 'normal' })
        expect.soft(m.font.body).toBe(m.font.token)
        expect.soft(m.font.code).toBe(m.font.mono)
        checks++
      }
    }
    expect.soft(checks).toBe(CASES.length * 2)
    expect.soft(CASES.length, 'variants plus ink colours plus shadcn base x accent').toBeGreaterThan(8)
    expect.soft(states, 'role states').toEqual(expectedStates)
  })
}

test('the shadcn error override applies only where fg-negative still fails, so it cannot outlive the token fix', async ({ page }) => {
  await page.goto('/index.html')
  const applied = []
  for (const { variant, attrs, label } of CASES) {
    for (const scheme of SCHEMES) {
      await measure(page, variant, scheme, attrs)
      if (!(await overridden(page))) continue
      const key = `${label}/${scheme}`
      applied.push(key)
      const rest = await page.evaluate(() => {
        const { over, contrast, probe } = window.ods
        document.getElementById('without-override')?.remove()
        const box = Object.assign(document.createElement('div'), { id: 'without-override' })
        box.style.setProperty('--color-error', 'var(--ods-fg-negative)')
        box.innerHTML = '<button id="cf-fill" class="btn btn-error">Error</button><button id="cf-outline" class="btn btn-error btn-outline">Error</button>'
        document.getElementById('app').append(box)
        const base = window.ods.base100()
        const fill = getComputedStyle(document.getElementById('cf-fill'))
        const bg = over(fill.backgroundColor, window.ods.page())
        return {
          active: getComputedStyle(document.getElementById('btn-error')).backgroundColor === probe('background-color:var(--ods-shadcn-destructive)', 'backgroundColor'),
          outline: contrast(over(getComputedStyle(document.getElementById('cf-outline')).color, base), base),
          fill: contrast(over(fill.color, bg), bg),
        }
      })
      await page.hover('#cf-fill')
      const hover = await filled(page, '#cf-fill', ':hover')
      await page.mouse.down()
      const pressed = await filled(page, '#cf-fill', ':active')
      await page.mouse.up()
      await page.mouse.move(0, 0)
      await page.evaluate(() => document.getElementById('without-override').remove())
      expect.soft(rest.active, `${key}: the override sets the error role`).toBe(true)
      expect.soft(hover.matches && pressed.matches, `${key}: pointer states applied`).toBe(true)
      expect.soft(Math.min(rest.outline, rest.fill, hover.ratio, pressed.ratio), `${key}: fg-negative clears 4.5:1 without the override; remove it`).toBeLessThan(4.5)
    }
  }
  expect(applied).toEqual(['shadcn/stone/blue/dark', 'shadcn/zinc/blue/dark'])
})

for (const [path, url] of [['plugin', '/index.html'], ['plugin-reverse', '/reverse.html']]) {
  test(`${path} path: the error override reaches nested themes that inherit the palette, not nested palettes`, async ({ page }) => {
    await page.goto(url)
    const results = {}
    for (const { variant, attrs, label } of CASES) {
      for (const scheme of SCHEMES) {
        await measure(page, variant, scheme, attrs)
        if (!(await overridden(page))) continue
        results[`${label}/${scheme}`] = await page.evaluate(() => {
          const { over, contrast } = window.ods
          const own = 'data-ods-variant="shadcn" data-ods-shadcn-base-color="gray" data-ods-scheme="light"'
          const btn = '<button class="btn btn-error btn-outline">Error</button>'
          document.getElementById('nested')?.remove()
          const box = Object.assign(document.createElement('div'), { id: 'nested' })
          box.innerHTML = `<div id="nest-inherit" data-theme="ods">${btn}</div><div id="nest-own" data-theme="ods" ${own}>${btn}</div>`
            + `<div ${own}><div id="nest-inner" data-theme="ods">${btn}</div></div>`
          document.getElementById('app').append(box)
          const read = (el, value) => {
            const probe = Object.assign(document.createElement('div'), { style: `background-color:${value}` })
            el.append(probe)
            const out = getComputedStyle(probe).backgroundColor
            probe.remove()
            return out
          }
          const out = Object.fromEntries(['nest-inherit', 'nest-own', 'nest-inner'].map((id) => {
            const el = document.getElementById(id)
            const base = over(read(el, 'var(--color-base-100)'), window.ods.page())
            const error = read(el, 'var(--color-error)')
            const source = read(el, id === 'nest-inherit' ? 'var(--ods-shadcn-destructive)' : 'var(--ods-fg-negative)')
            const text = contrast(over(getComputedStyle(el.querySelector('.btn')).color, base), base)
            return [id, { source: error === source, text: text >= 4.5 }]
          }))
          box.remove()
          return out
        })
      }
    }
    const ok = { source: true, text: true }
    expect.soft(Object.keys(results)).toEqual(['shadcn/stone/blue/dark', 'shadcn/zinc/blue/dark'])
    for (const [key, r] of Object.entries(results)) expect.soft(r, key).toEqual({ 'nest-inherit': ok, 'nest-own': ok, 'nest-inner': ok })
  })
}

test('the reverse-order page carries the same fixture markup', () => {
  const body = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').split('<body>')[1]
  expect(body('reverse.html')).toBe(body('index.html'))
  expect(readFileSync(new URL('../src/reverse.css', import.meta.url), 'utf8').split('\n').slice(0, 2)).toEqual(['@import "tailwindcss";', '@import "@osmova/design-system/css";'])
  expect(readFileSync(new URL('../src/daisyui.css', import.meta.url), 'utf8').split('\n').slice(0, 2)).toEqual(['@import "@osmova/design-system/css";', '@import "tailwindcss";'])
})

test('plugin path: an OS dark preference does not move a light document', async ({ page }) => {
  await page.goto('/index.html')
  const light = await measure(page, 'default', 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  const os = await measure(page, 'default', 'light')
  expect(os.colorScheme).toBe('light')
  expect(os.scheme.dark).toBe('normal')
  expect(os.roles).toEqual(light.roles)
  expect(os.base).toEqual(light.base)
})

test('without daisyUI: font defaults, namespaced utilities and custom variants on 8 variants x 2 schemes', async ({ page }) => {
  await page.goto('/tailwind.html')
  const bodyFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily)
  expect(bodyFont).not.toMatch(/^ui-sans-serif/)
  for (const variant of VARIANTS) {
    for (const scheme of SCHEMES) {
      const m = await measure(page, variant, scheme)
      expect(m.font.body, `${variant}/${scheme}`).toBe(m.font.token)
      expect(m.font.code, `${variant}/${scheme}`).toBe(m.font.mono)
      expect(m.tailwind, `${variant}/${scheme}`).toEqual({ bg: true, fg: true, height: true, radius: true })
      expect(m.customVariants.app).toBe(VARIANTS.indexOf(variant) + 1)
      expect(m.customVariants.portal).toBe(VARIANTS.indexOf(variant) + 1)
      expect(m.scheme.portal).toBe(scheme === 'dark' ? '1px' : '2px')
      expect(m.colorScheme).toBe(scheme)
      const invalid = await page.evaluate((names) => names.filter((n) => !CSS.supports('color', getComputedStyle(document.documentElement).getPropertyValue(n).trim())), colorTokens)
      expect(invalid, `${variant}/${scheme}: colour theme names that do not resolve to a colour`).toEqual([])
    }
  }
  expect(colorTokens.length).toBeGreaterThan(60)
})

const cdnMarkup = `<!doctype html><html data-ods-variant="default" data-ods-scheme="light"><head>
${['tokens.css', 'daisyui.css', 'themes.css', 'cdn.css'].map((f) => `<link rel="stylesheet" href="http://cdn.test/${f}">`).join('\n')}
</head><body><main>
${ROLES.map((r) => `<button id="btn-${r}" class="btn btn-${r}">${r}</button>`).join('')}
${STYLES.flatMap((k) => ROLES.map((r) => `<button id="${k}-${r}" class="btn btn-${r} btn-${k}">${r}</button>`)).join('')}
<button id="btn-base" class="btn">Button</button><input id="input" class="input"><select id="select" class="select"><option>Select</option></select>
<input id="checkbox" type="checkbox" class="checkbox" checked><div id="card" class="card card-border bg-base-100"><div class="card-body">Card <code id="code">code</code></div></div>
</main></body></html>`

async function openCdn(page, files) {
  await page.route('http://cdn.test/**', (route) => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (!files.includes(name)) return route.fulfill({ status: 404, body: '' })
    return route.fulfill({ status: 200, contentType: 'text/css', body: readFileSync(cdnFiles[name], 'utf8') })
  })
  await page.route('http://page.test/', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: cdnMarkup }))
  await page.goto('http://page.test/')
}

// cdn.css rules as the browser parses them: [selector, [[name, value]...]], custom properties.
const cdnRules = (page) => page.evaluate((css) => {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  return [...sheet.cssRules].filter((r) => r.style).map((r) => [r.selectorText, [...r.style].filter((n) => n.startsWith('--')).map((n) => [n, r.style.getPropertyValue(n).trim()])])
}, readFileSync(cdnFiles['cdn.css'], 'utf8'))

// Each bridged variable must hold a valid value of its type that equals its ODS source.
async function bridgeMatches(page) {
  return page.evaluate(([[, bridge], ...rules]) => {
    const root = getComputedStyle(document.documentElement)
    const type = (name, value) => (name.startsWith('--color-') ? 'color' : /font/.test(name) ? 'font-family' : /^-?[\d.]+$/.test(value) ? 'opacity' : 'width')
    const compute = (prop, value) => {
      const el = document.createElement('div')
      el.style.cssText = 'position:absolute;visibility:hidden'
      el.style.setProperty(prop, value)
      document.body.append(el)
      const out = el.style.getPropertyValue(prop) ? getComputedStyle(el).getPropertyValue(prop) : null
      el.remove()
      return out
    }
    return bridge.map(([name, value]) => {
      const override = rules.findLast(([selector, decls]) => document.documentElement.matches(selector) && decls.some(([n]) => n === name))
      return [name, override ? override[1].find(([n]) => n === name)[1] : value]
    }).filter(([name, value]) => {
      const prop = type(name, value)
      const actual = root.getPropertyValue(name).trim()
      if (!actual || !CSS.supports(prop, actual)) return true
      const got = compute(prop, actual)
      return got === null || got !== compute(prop, value)
    }).map(([name]) => name)
  }, await cdnRules(page))
}

for (const os of ['light', 'dark']) {
  test(`CDN path: cdn.css outweighs the bundled themes on 8 variants and every palette x 2 schemes (OS ${os})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: os })
    await openCdn(page, Object.keys(cdnFiles))
    expect.soft((await cdnRules(page))[0][1].map(([name]) => name)).toEqual(expect.arrayContaining(['--depth', '--noise', '--default-font-family', '--font-mono', '--size-field', '--color-primary']))
    const states = {}
    for (const { variant, attrs, label } of CASES) {
      for (const scheme of SCHEMES) {
        const key = `${label}/${scheme}`
        const m = await measure(page, variant, scheme, attrs)
        const failures = themeGate(m)
        record(`cdn-os-${os}`, key, m, failures)
        states[key] = report[`cdn-os-${os}`][key].states = await measureStates(page)
        expect.soft(await bridgeMatches(page), key).toEqual([])
        expect.soft(m.colorScheme, key).toBe(scheme)
        if (!NONE.has(variant)) expect.soft(failures, key).toEqual(EXCEPTIONS[key]?.gate ?? [])
        expect.soft(m.font.body, `${key}: body font`).toBe(m.font.token)
        if (label === 'term') {
          expect.soft(m.font.body, 'term body font leaves the daisyUI system stack').not.toMatch(/^ui-sans-serif/)
          expect.soft(await page.evaluate(() => window.ods.probe('font-family:var(--font-mono)', 'fontFamily')), 'term mono font').toBe(m.font.mono)
        }
      }
    }
    expect.soft(states, 'role states').toEqual(expectedStates)
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
    expect.soft(await bridgeMatches(page), 'data-theme=dark on <html>').toEqual([])
  })
}

test('CDN path control: without cdn.css the bundled light theme wins over the ODS tokens', async ({ page }) => {
  await openCdn(page, ['tokens.css', 'daisyui.css', 'themes.css'])
  await measure(page, 'default', 'dark')
  const missing = await bridgeMatches(page)
  expect(missing).toContain('--color-primary')
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('light')
})
