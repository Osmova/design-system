import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

const require = createRequire(import.meta.url)
const VARIANTS = ['win', 'ink', 'one', 'term', 'shadcn', 'zen', 'default', 'glass']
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
const colorTokens = [...readFileSync(require.resolve('@osmova/design-system/tailwind'), 'utf8').matchAll(/--color-ods-[\w-]+: var\((--ods-[\w-]+)\)/g)].map((m) => m[1])
const bridge = [...readFileSync(cdnFiles['cdn.css'], 'utf8').matchAll(/(--[\w-]+): (var\(--ods-[\w-]+\)|calc\([^;]+\));/g)].map((m) => [m[1], m[2]])

// Runs in the page: switches attributes only, then measures the computed result.
async function measure(page, variant, scheme) {
  return page.evaluate(([variant, scheme, roles]) => {
    const html = document.documentElement
    if (!document.getElementById('settled')) document.head.append(Object.assign(document.createElement('style'), { id: 'settled', textContent: '*,*::before,*::after{transition:none!important;animation:none!important}' }))
    html.setAttribute('data-ods-variant', variant)
    html.setAttribute('data-ods-scheme', scheme)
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
    const style = (el) => getComputedStyle(el)
    const probe = (css, prop) => {
      const el = document.createElement('div')
      el.style.cssText = `position:absolute;visibility:hidden;width:1rem;${css}`
      document.body.append(el)
      const value = prop === 'height' ? el.getBoundingClientRect().height : style(el)[prop]
      el.remove()
      return value
    }
    const byId = (id) => document.getElementById(id)
    const canvasBase = scheme === 'dark' ? [0, 0, 0] : [255, 255, 255]
    const page = over(style(html).backgroundColor, canvasBase)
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
  }, [variant, scheme, ROLES])
}

function themeGate(m) {
  const failures = []
  for (const [role, r] of Object.entries(m.roles)) {
    if (r.contrast < 4.5) failures.push(`${role} contrast ${r.contrast.toFixed(2)}`)
    if (!r.mapped) failures.push(`${role} does not read the ods theme`)
  }
  for (const [level, b] of Object.entries(m.base)) if (b.contrast !== undefined && b.contrast < 4.5) failures.push(`base-${level} contrast ${b.contrast.toFixed(2)}`)
  for (const key of ['btn', 'input', 'select']) if (m.size[key] !== undefined && Math.abs(m.size[key] - m.size.md) > 0.5) failures.push(`${key} height ${m.size[key]} != ${m.size.md}`)
  for (const [key, token] of [['btn', 'field'], ['input', 'field'], ['card', 'box'], ['checkbox', 'selector']]) {
    if (m.radius[key] && m.radius[key] !== m.radius[token]) failures.push(`${key} radius ${m.radius[key]} != ${m.radius[token]}`)
  }
  if (m.border.btn && m.border.btn !== m.border.token) failures.push(`btn border ${m.border.btn} != ${m.border.token}`)
  return failures
}

const distinct = (colors) => new Set(colors.map((c) => c.join(','))).size

function record(path, variant, scheme, m, failures) {
  report[path] ??= {}
  report[path][`${variant}/${scheme}`] = {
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

test('plugin path: the ods theme on 8 variants x 2 schemes, switched by attributes only', async ({ page }) => {
  await page.goto('/index.html')
  let checks = 0
  for (const variant of VARIANTS) {
    for (const scheme of SCHEMES) {
      const m = await measure(page, variant, scheme)
      const failures = themeGate(m)
      record('plugin', variant, scheme, m, failures)
      expect(m.colorScheme, `${variant}/${scheme}`).toBe(scheme)
      expect(Object.keys(m.roles)).toHaveLength(8)
      if (!NONE.has(variant)) expect(failures, `${variant}/${scheme}`).toEqual([])
      else expect(report.plugin[`${variant}/${scheme}`], `${variant}/${scheme}: the collapse behind the none exception`).toMatchObject({ distinctRoleFills: 2, distinctBaseLevels: 1, neutralButtonOnPage: 'same fill' })
      expect(m.tailwind, `${variant}/${scheme}`).toEqual({ bg: true, height: true, radius: true })
      expect(m.customVariants, `${variant}/${scheme}`).toEqual({ app: VARIANTS.indexOf(variant) + 1, portal: VARIANTS.indexOf(variant) + 1, portalUnderBody: true })
      expect(m.scheme, `${variant}/${scheme}`).toEqual(scheme === 'dark'
        ? { app: '1px', portal: '1px', dark: '3px', portalDark: '3px' }
        : { app: '2px', portal: '2px', dark: 'normal', portalDark: 'normal' })
      expect(m.font.body).toBe(m.font.token)
      expect(m.font.code).toBe(m.font.mono)
      checks++
    }
  }
  expect(checks).toBe(16)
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
      expect(m.tailwind, `${variant}/${scheme}`).toEqual({ bg: true, height: true, radius: true })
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
<button id="btn-base" class="btn">Button</button><input id="input" class="input"><select id="select" class="select"><option>Select</option></select>
<input id="checkbox" type="checkbox" class="checkbox" checked><div id="card" class="card card-border bg-base-100"><div class="card-body">Card</div></div>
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

async function bridgeMatches(page) {
  return page.evaluate((bridge) => {
    const probe = (value) => {
      const el = document.createElement('div')
      el.style.cssText = `position:absolute;--probe:${value};width:var(--probe, 0px);background-color:var(--probe)`
      document.body.append(el)
      const out = getComputedStyle(el).backgroundColor + '|' + getComputedStyle(el).width
      el.remove()
      return out
    }
    return bridge.filter(([name, value]) => probe(`var(${name})`) !== probe(value)).map(([name]) => name)
  }, bridge)
}

for (const os of ['light', 'dark']) {
  test(`CDN path: cdn.css outweighs the bundled themes on 8 variants x 2 schemes (OS ${os})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: os })
    await openCdn(page, Object.keys(cdnFiles))
    expect(bridge.length).toBeGreaterThan(20)
    for (const variant of VARIANTS) {
      for (const scheme of SCHEMES) {
        const m = await measure(page, variant, scheme)
        const failures = themeGate(m)
        record(`cdn-os-${os}`, variant, scheme, m, failures)
        expect(await bridgeMatches(page), `${variant}/${scheme}`).toEqual([])
        expect(m.colorScheme, `${variant}/${scheme}`).toBe(scheme)
        if (!NONE.has(variant)) expect(failures, `${variant}/${scheme}`).toEqual([])
      }
    }
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
    expect(await bridgeMatches(page), 'data-theme=dark on <html>').toEqual([])
  })
}

test('CDN path control: without cdn.css the bundled light theme wins over the ODS tokens', async ({ page }) => {
  await openCdn(page, ['tokens.css', 'daisyui.css', 'themes.css'])
  await measure(page, 'default', 'dark')
  const missing = await bridgeMatches(page)
  expect(missing).toContain('--color-primary')
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('light')
})
