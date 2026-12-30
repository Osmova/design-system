import { expect, test, type Page } from '@playwright/test'
import { expectations, expectationSlots, stateExpectations, stateExpectationSlots } from '../../../../packages/quasar/tests/runtime/shadcn-expectations.mjs'
import { SHADCN_PALETTES, CANONICAL_VARIANTS, applyShadcn, applyTheme, computed, resolvedColor } from './helpers'
import { assertNoPageOverflow, focusBoundaryContrast, native, paint, settle } from './shadcn-browser'

const roles = ['primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info']
const rgb = (hex: string) => hex.match(/../g)!.map(value => parseInt(value, 16))
const cell = (table: string[][], key: string, slots: string[], slot: string) => rgb(table.find(row => row[0] === key)![slots.indexOf(slot) + 1])

async function keyboardFocus(page: Page, selector: string) {
  await page.keyboard.press('Tab')
  await page.locator(selector).first().focus()
  await expect(page.locator(selector).first()).toBeFocused()
  expect(await page.locator(selector).first().evaluate(element => element.matches(':focus-visible'))).toBe(true)
  await settle(page)
}

for (const entry of ['/conformance.html', '/conformance-layered.html']) {
  for (const mode of ['light', 'dark'] as const) {
    test(`outlined field rest stroke and static native date labels ${entry} ${mode}`, async ({ page }, testInfo) => {
      await page.goto(entry)
      await applyShadcn(page, mode, 'neutral')
      await settle(page)
      const fixture = page.locator(native('outlined-fields'))
      const field = (name: string) => fixture.locator(`.ods-probe-${name}`)
      const control = (name: string) => field(name).locator('.q-field__control')
      const outline = (element: Element) => {
        const { colorScheme, backgroundColor, boxShadow } = getComputedStyle(element)
        const { borderTopColor, borderTopWidth, borderTopStyle } = getComputedStyle(element, '::before')
        // The upstream input colour as resolved at this control, so local schemes compare against their own edge.
        const probe = document.createElement('span')
        probe.style.color = 'var(--ods-control-stroke-strong)'
        element.append(probe)
        const edge = getComputedStyle(probe).color
        probe.remove()
        // The stroke's contrast against the fill it is drawn on, composited down the ancestor chain.
        const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!
        const rgba = (color: string) => {
          ctx.clearRect(0, 0, 1, 1)
          ctx.fillStyle = color
          ctx.fillRect(0, 0, 1, 1)
          const data = ctx.getImageData(0, 0, 1, 1).data
          return [data[0], data[1], data[2], data[3] / 255]
        }
        const over = (front: number[], back: number[]) => [0, 1, 2].map(i => front[i] * front[3] + back[i] * (1 - front[3])).concat(1)
        const luminance = (color: number[]) => color.slice(0, 3).reduce((sum, channel, index) => {
          const n = channel / 255
          return sum + [0.2126, 0.7152, 0.0722][index] * (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
        }, 0)
        const chain: Element[] = []
        for (let node: Element | null = element; node; node = node.parentElement) chain.unshift(node)
        const surface = chain.reduce((back, node) => over(rgba(getComputedStyle(node).backgroundColor), back), [255, 255, 255, 1])
        const [a, b] = [luminance(over(rgba(borderTopColor), surface)), luminance(surface)]
        const strokeContrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
        return { colorScheme, fill: backgroundColor, halo: boxShadow, stroke: borderTopColor, width: borderTopWidth, style: borderTopStyle, edge, strokeContrast }
      }
      const stroke = async (name: string) => (await control(name).evaluate(outline)).stroke
      const label = (name: string) => field(name).locator('.q-field__label').evaluate(element => getComputedStyle(element).transform)

      const evidence: Record<string, unknown> = {}
      // 0.12 (43a6ec0/0d878cc): the rest edge is the exact upstream input colour; 3:1 is restored under increased contrast.
      // Every caller samples default media, where the focus stroke alone must still reach 3:1 against its fill.
      const compare = (rest: Awaited<ReturnType<typeof outline>>, focus: Awaited<ReturnType<typeof outline>>, name: string) => {
        expect(rest.stroke, `${name}: rest edge is the upstream input colour`).toBe(rest.edge)
        expect(focus.stroke, `${name}: focus edge differs from the rest edge`).not.toBe(rest.stroke)
        expect(focus.strokeContrast, `${name}: focus stroke against its fill`).toBeGreaterThanOrEqual(3)
        return { restEdge: rest.edge, focusContrast: focus.strokeContrast }
      }
      const capture = async (state: string) => {
        if (entry !== '/conformance.html' || testInfo.project.name !== 'desktop' || !process.env.ODS_FIELD_CROPS) return
        await field('text').scrollIntoViewIfNeeded()
        const bounds = await field('text').boundingBox()
        if (!bounds) throw new Error('Field crop is not visible')
        const { x, y, width, height } = bounds
        const body = await page.screenshot({ clip: { x: x - 5, y: y - 5, width: width + 10, height: height + 10 }, caret: 'hide' })
        await testInfo.attach(`neutral-${mode}-${state}`, { body, contentType: 'image/png' })
      }
      expect(await label('text')).toBe('none')
      await expect(field('unlabeled')).not.toHaveClass(/q-field--labeled/)
      await expect(field('unlabeled').locator('.q-field__label')).toHaveCount(0)
      for (const name of ['select', 'stacked', 'date', 'text', 'notes']) {
        await expect(field(name)).not.toHaveClass(/q-field--(?:focused|highlighted)/)
        const rest = await control(name).evaluate(outline)
        const restLabel = await label(name)
        if (name === 'text') await capture('rest')
        const input = field(name).locator('input, textarea').first()
        await input.focus()
        await expect(field(name)).toHaveClass(/q-field--focused/)
        await settle(page)
        const focus = await control(name).evaluate(outline)
        expect(focus.colorScheme).toBe(mode)
        expect(focus.stroke, `${name} focus stroke`).toBe(await resolvedColor(page, '--ods-field-focus-stroke'))
        const contrasts = compare(rest, focus, name)
        if (name === 'text') await capture('focus')
        const focusLabel = await label(name)
        if (name === 'date') expect(focusLabel).toBe(await label('text'))
        evidence[name] = { rest, focus, ...contrasts, restLabel, focusLabel }
        await input.blur()
        await settle(page)
        if (name === 'date' || name === 'stacked') expect(await label(name)).toBe(await label('text'))
      }

      expect(await stroke('error')).toBe(await resolvedColor(page, '--ods-stroke-error'))
      for (const name of ['readonly', 'disabled']) {
        expect(await stroke(name)).toBe(await resolvedColor(page, '--ods-control-stroke-strong'))
      }
      for (const media of ['default', 'increased', 'forced'] as const) {
        await page.emulateMedia({ contrast: media === 'increased' ? 'more' : 'no-preference', forcedColors: media === 'forced' ? 'active' : 'none', colorScheme: mode })
        await settle(page)
        const states: Record<string, unknown> = {}
        for (const name of ['text', 'error', 'readonly', 'disabled']) {
          const sample = await control(name).evaluate(outline)
          const { borderContrast } = await paint(control(name))
          expect(sample.width).toBe('1px')
          if (media === 'default' && name !== 'error') expect(sample.stroke, `${name}: upstream rest edge`).toBe(sample.edge)
          else expect(borderContrast, `${media} ${name} edge`).toBeGreaterThanOrEqual(3)
          if (name === 'text' && media === 'increased') expect(sample.stroke).toBe(await resolvedColor(page, '--ods-control-stroke-strong'))
          states[name] = { ...sample, borderContrast }
        }
        for (const name of ['text', 'error']) {
          const input = field(name).locator('input')
          await input.focus()
          await settle(page)
          states[`${name}Focus`] = { ...await control(name).evaluate(outline), contrast: (await paint(control(name))).borderContrast }
          await input.blur()
          await settle(page)
        }
        evidence[media] = states
      }
      await page.emulateMedia({ forcedColors: 'none', colorScheme: null })
      await settle(page)
      const input = field('text').locator('input')
      const rest = await stroke('text')
      await page.evaluate(() => document.body.style.setProperty('--ods-stroke-strong', '#7bc1ff'))
      await settle(page)
      expect(await stroke('text')).toBe(rest)
      await input.focus()
      await settle(page)
      expect(await stroke('text')).toBe('rgb(123, 193, 255)')
      evidence.simulated = { rest, focus: await control('text').evaluate(outline) }
      await input.blur()
      await page.evaluate(() => document.body.style.removeProperty('--ods-stroke-strong'))
      const palettes: Record<string, unknown> = {}
      for (const palette of SHADCN_PALETTES) {
        await applyShadcn(page, mode, palette)
        await settle(page)
        const paletteRest = await control('text').evaluate(outline)
        const outlineButton = page.locator('[data-native="roles"] > .q-btn--outline')
        await expect(outlineButton, `${palette}: outline button shares the field rest edge`).toHaveCSS('border-top-color', paletteRest.stroke)
        await input.focus()
        await settle(page)
        const paletteFocus = await control('text').evaluate(outline)
        expect(paletteFocus.stroke).toBe(await resolvedColor(page, '--ods-field-focus-stroke'))
        await input.blur()
        await page.emulateMedia({ contrast: 'more' })
        await settle(page)
        const increased = await control('text').evaluate(outline)
        expect(increased.stroke).toBe(await resolvedColor(page, '--ods-control-stroke-strong'))
        await expect(outlineButton, `${palette}: increased contrast restores the strong outline`).toHaveCSS('border-top-color', increased.stroke)
        palettes[palette] = { rest: paletteRest, focus: paletteFocus, ...compare(paletteRest, paletteFocus, palette), increased }
        await page.emulateMedia({ contrast: 'no-preference' })
      }
      evidence.palettes = palettes
      await applyShadcn(page, mode, 'zinc')
      await page.locator('body').evaluate(body => { body.dataset.odsShadcnAccent = 'blue' })
      await settle(page)
      const accentRest = await control('text').evaluate(outline)
      await input.focus()
      await settle(page)
      const accentFocus = await control('text').evaluate(outline)
      expect(accentRest.colorScheme).toBe(mode)
      expect(accentFocus.stroke).toBe(await resolvedColor(page, '--ods-stroke-focus'))
      await input.blur()
      await page.emulateMedia({ contrast: 'more' })
      await settle(page)
      const accentIncreased = await control('text').evaluate(outline)
      expect(accentIncreased.stroke).toBe(await resolvedColor(page, '--ods-control-stroke-strong'))
      evidence.accent = { accentRest, accentFocus, ...compare(accentRest, accentFocus, 'Zinc/blue'), accentIncreased }
      await page.emulateMedia({ contrast: 'no-preference' })
      await settle(page)

      const localScheme = mode === 'light' ? 'dark' : 'light'
      const localName = `local-${localScheme}`
      const localRest = await control(localName).evaluate(outline)
      await field(localName).locator('input').focus()
      await settle(page)
      const localFocus = await control(localName).evaluate(outline)
      expect(localRest.colorScheme).toBe(localScheme)
      expect(localFocus.colorScheme).toBe(localScheme)
      evidence[localName] = { localRest, localFocus, ...compare(localRest, localFocus, localName) }
      await applyTheme(page, 'light', 'win')
      await fixture.evaluate((root, scheme) => {
        root.classList.add('ods-ui', 'ods-variant-shadcn', `ods-theme-${scheme}`)
        root.setAttribute('data-ods-shadcn-base-color', 'zinc')
        root.setAttribute('data-ods-shadcn-accent', 'blue')
      }, mode)
      await settle(page)
      const customRest = await control('text').evaluate(outline)
      await input.focus()
      await settle(page)
      const customFocus = await control('text').evaluate(outline)
      expect(customRest.colorScheme).toBe(mode)
      expect(customRest.stroke).toBe(accentRest.stroke)
      expect(customFocus.stroke).toBe(accentFocus.stroke)
      evidence.customRoot = { customRest, customFocus }
      await testInfo.attach('field-paint', { body: JSON.stringify(evidence), contentType: 'application/json' })
    })

    // The 0.11 light-dark() fallback test is gone: 0.12 draws the rest edge from --ods-control-stroke-strong, without light-dark().
  }

  for (const palette of SHADCN_PALETTES) for (const mode of ['light', 'dark'] as const) {
    test(`shadcn source-calibrated role states and standalone ${entry} ${palette}/${mode}`, async ({ page }) => {
      test.setTimeout(120_000)
      const consoleErrors: string[] = []
      const failedRequests: string[] = []
      page.on('pageerror', error => consoleErrors.push(error.message))
      page.on('requestfailed', request => failedRequests.push(request.url()))
      await page.goto(entry)
      await applyShadcn(page, mode, palette)
      await settle(page)
      const key = `${palette}-${mode}`
      expect(await page.evaluate(() => [...document.styleSheets].some(sheet => sheet.href?.includes('gallery'))), 'no gallery helper stylesheet').toBe(false)
      expect(await page.locator('[data-conformance]').evaluate(element => getComputedStyle(element).fontFamily)).toContain('Geist')
      expect((await paint(page.locator(native('default-button')))).background).toEqual(cell(expectations, key, expectationSlots, 'color-primary'))

      for (const role of roles) {
        const selector = `[data-role="${role}"]`
        const button = page.locator(selector)
        const rest = await paint(button)
        expect(rest.textContrast, `${role} rest foreground`).toBeGreaterThanOrEqual(4.5)
        await button.hover()
        await settle(page)
        const hover = await paint(button)
        expect(hover.background, `${role} hover matches calibrated source`).toEqual(cell(stateExpectations, key, stateExpectationSlots, `color-${role}-hover`))
        expect(hover.color, `${role} hover keeps on-fill`).toEqual(rest.color)
        expect(hover.textContrast, `${role} hover contrast`).toBeGreaterThanOrEqual(4.5)
        await page.mouse.down()
        try {
          await settle(page)
          const pressed = await paint(button)
          expect(pressed.background, `${role} pressed matches calibrated source`).toEqual(cell(stateExpectations, key, stateExpectationSlots, `color-${role}-pressed`))
          expect(pressed.color, `${role} pressed keeps on-fill`).toEqual(rest.color)
          expect(pressed.textContrast, `${role} pressed contrast`).toBeGreaterThanOrEqual(4.5)
        } finally { await page.mouse.up() }
        await page.mouse.move(0, 0)
      }
      expect(await computed(page, native('default-button'), 'text-transform')).toBe('none')
      expect(await computed(page, native('weight'), 'font-weight')).toBe('700')
      expect(await computed(page, native('literal'), 'background-color')).toBe('rgb(229, 57, 53)')
      expect(await computed(page, native('literal'), 'color')).toBe('rgb(255, 255, 255)')
      expect(await computed(page, native('author-inline'), 'color')).toBe(await resolvedColor(page, '--ods-text-on-primary'))
      expect(await computed(page, native('author-important'), 'color')).toBe('rgb(255, 0, 255)')
      // Direct literal and disabled fixtures are author intent/WCAG exemptions;
      // they are not silently used to lower the semantic contrast requirement.
      await keyboardFocus(page, native('default-button'))
      const focused = await paint(page.locator(native('default-button')))
      expect(focused.outerBand, 'upstream 3px ring').toBe(true)
      expect(focused.focusOutsideContrast, 'meaningful focus boundary').toBeGreaterThanOrEqual(3)
      await keyboardFocus(page, '[data-native="anatomy"] input')
      const field = page.locator('[data-native="anatomy"] .q-field').first()
      await expect(field).toHaveClass(/q-field--focused/)
      const focusFrame = await field.locator('.q-field__control').evaluate(element => {
        const style = getComputedStyle(element, '::after')
        const sides = [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].map(parseFloat)
        return style.display === 'none' || style.content === 'none' || sides[2] === 0 || sides.every(width => width === sides[2])
      })
      expect(focusFrame, 'focus may use a native perimeter, never a Fluent-only bottom bar').toBe(true)
      await page.locator(native('default-button')).focus()
      const boundary = await paint(page.locator('[data-native="anatomy"] .q-field__control').first())
      expect(boundary.borderContrast, 'enabled input boundary against actual surface').toBeGreaterThanOrEqual(3)

      for (const localMode of ['dark', 'light'] as const) {
        const group = page.locator(`[data-scheme="${localMode}"]`)
        for (const family of ['card', 'input', 'select', 'file', 'checkbox', 'radio', 'toggle', 'slider', 'range', 'color', 'date', 'time', 'list', 'panels', 'table', 'markup', 'pagination', 'progress', 'skeleton', 'tree', 'stepper', 'timeline', 'chat', 'carousel', 'uploader']) {
          const component = group.locator(`[data-native="${family}"]`).first()
          await expect(component).toBeAttached()
          const localPrimary = await component.evaluate(element => {
            // QInput forwards attributes to a void input node. Resolve at its
            // native QField scheme boundary, never in a non-rendered child.
            const owner = element.closest('.q-field') ?? element
            const probe = document.createElement('span')
            probe.style.color = 'var(--q-primary)'
            owner.append(probe)
            const color = getComputedStyle(probe).color
            probe.remove()
            return color
          })
          const source = cell(expectations, `${palette}-${localMode}`, expectationSlots, 'color-primary')
          expect(localPrimary, `${family} native ${localMode} complete palette bridge`).toBe(`rgb(${source.join(', ')})`)
        }
      }
      await assertNoPageOverflow(page)
      expect(consoleErrors).toEqual([])
      expect(failedRequests).toEqual([])
    })
  }
}

for (const palette of SHADCN_PALETTES) for (const mode of ['light', 'dark'] as const) {
  test(`shadcn controller persistence/system/native switching ${palette}/${mode}`, async ({ page }) => {
    await page.goto('/conformance.html?persist=1')
    await applyShadcn(page, mode, palette)
    const painted = await computed(page, native('default-button'), 'background-color')
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('qds.shadcn.conformance')!))
    expect(stored).toEqual({ mode, variant: 'shadcn', shadcnBaseColor: palette, shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm' })
    await page.reload()
    await expect(page.locator('body')).toHaveAttribute('data-ods-shadcn-base-color', palette)
    expect(await computed(page, native('default-button'), 'background-color')).toBe(painted)
    for (const variant of CANONICAL_VARIANTS) {
      await applyTheme(page, mode, variant)
      if (variant !== 'shadcn') await expect(page.locator('body')).not.toHaveAttribute('data-ods-shadcn-base-color')
    }
    await applyShadcn(page, mode, palette)
    expect(await computed(page, native('default-button'), 'background-color')).toBe(painted)
    await page.evaluate(() => (window as unknown as { __odsGallery: { setMode: (value: string) => void } }).__odsGallery.setMode('system'))
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(page.locator('body')).toHaveAttribute('data-ods-resolved', 'dark')
    await page.emulateMedia({ colorScheme: 'light' })
    const body = page.locator('body')
    await expect(body).toHaveAttribute('data-ods-resolved', 'light')
    await expect(body).toHaveClass(/ods-theme-light/)
    await expect(body).not.toHaveClass(/body--dark/)
    const neutralLight = cell(expectations, 'neutral-light', expectationSlots, 'color-primary')
    const physicalBackground = async () => (await paint(page.locator(native('default-button')))).background
    // CSS-only adoption: genuine mounted native controls, no generated specimen.
    await page.evaluate(() => { document.body.removeAttribute('data-ods-shadcn-base-color') })
    await expect.poll(physicalBackground, { message: 'omitted CSS palette reaches frozen Neutral/light paint' }).toEqual(neutralLight)
    await page.evaluate(() => { document.body.setAttribute('data-ods-shadcn-base-color', 'invalid') })
    await expect.poll(physicalBackground, { message: 'invalid CSS palette reaches frozen Neutral/light paint' }).toEqual(neutralLight)
    await page.evaluate(() => (window as unknown as { __odsGallery: { setShadcnBaseColor: (value: string) => void } }).__odsGallery.setShadcnBaseColor('invalid'))
    await expect(body).toHaveAttribute('data-ods-shadcn-base-color', 'neutral')
    await expect.poll(physicalBackground, { message: 'invalid JS palette reaches frozen Neutral/light paint' }).toEqual(neutralLight)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('qds.shadcn.conformance')!))).toEqual({ mode: 'system', variant: 'shadcn', shadcnBaseColor: 'neutral', shadcnAccent: 'none', inkColor: 'charcoal', zenPalette: 'calm' })
  })
}

test('shadcn controlled native RTL/forced colors/reduced motion/transparency/contrast', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active', contrast: 'more' })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'forced-colors', value: 'active' },
    { name: 'prefers-reduced-transparency', value: 'reduce' }, { name: 'prefers-contrast', value: 'more' },
  ] })
  await page.goto('/conformance.html')
  await applyShadcn(page, 'dark', 'slate')
  expect(await page.evaluate(() => ['(prefers-reduced-motion: reduce)', '(forced-colors: active)', '(prefers-reduced-transparency: reduce)', '(prefers-contrast: more)'].every(query => matchMedia(query).matches))).toBe(true)
  await page.getByRole('button', { name: 'Native RTL', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await keyboardFocus(page, native('default-button'))
  const focus = await paint(page.locator(native('default-button')))
  expect(focus.outlineWidth).toBeGreaterThanOrEqual(2)
  expect(focus.focusContrast).toBeGreaterThanOrEqual(3)
  await expect(page.locator('[data-scheme="dark"] [data-native="slider"]')).toHaveAttribute('aria-orientation', 'horizontal')
  for (const pseudo of [undefined, '::before', '::after']) {
    const duration = await computed(page, '[data-scheme="dark"] [data-native="skeleton"]', 'animation-duration', pseudo)
    expect(parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000), `native skeleton ${pseudo ?? 'root'} motion`).toBeLessThanOrEqual(0.01)
  }
  expect(await computed(page, '.ods-window', 'backdrop-filter')).toBe('none')
  await assertNoPageOverflow(page)
})

test('native QWindow normal focus / five palettes / author paint / state props', async ({ page }, info) => {
  test.setTimeout(120_000)
  await page.goto('/conformance.html')
  for (const variant of CANONICAL_VARIANTS.filter(variant => variant !== 'shadcn')) for (const mode of ['light', 'dark'] as const) {
    await applyTheme(page, mode, variant)
    await settle(page)
    const window = page.locator('.ods-window')
    await keyboardFocus(page, '.ods-window__action--close')
    const focus = await paint(window.locator('.ods-window__action--close'))
    expect(focus.outlineWidth, `${variant}/${mode} window focus`).toBeGreaterThanOrEqual(2)
    expect.soft(focus.focusContrast, `${variant}/${mode} library-controlled normal window focus`).toBeGreaterThanOrEqual(3)
  }
  const boundaries = []
  for (const palette of SHADCN_PALETTES) for (const mode of ['light', 'dark'] as const) {
    await applyShadcn(page, mode, palette)
    await keyboardFocus(page, '.ods-window__action--close')
    const boundary = await focusBoundaryContrast(page.locator('.ods-window__action--close'))
    boundaries.push({ palette, mode, ...boundary })
    expect.soft(boundary.inside, `${palette}/${mode} focus band against destructive fill`).toBeGreaterThanOrEqual(3)
    expect.soft(boundary.outside, `${palette}/${mode} focus band against native titlebar`).toBeGreaterThanOrEqual(3)
    expect.soft(boundary.text, `${palette}/${mode} close on-fill contrast`).toBeGreaterThanOrEqual(4.5)
    expect(boundary.outerBand).toBe(true)
  }
  await info.attach('qwindow-five-palette-focus-boundaries', { body: JSON.stringify(boundaries), contentType: 'application/json' })
  await test.step('author paint preserves native props/focus; arbitrary author contrast is not a palette guarantee', async () => {
    await page.getByRole('button', { name: 'Toggle author titlebar paint', exact: true }).click()
    for (const variant of CANONICAL_VARIANTS) {
      await applyTheme(page, 'light', variant)
      await keyboardFocus(page, '.ods-window__action--close')
      expect(await computed(page, '.ods-window__titlebar', 'background-color')).toBe('rgb(37, 99, 235)')
      expect((await paint(page.locator('.ods-window__action--close'))).outlineWidth).toBeGreaterThanOrEqual(2)
    }
    await page.getByRole('button', { name: 'Toggle author titlebar paint', exact: true }).click()
  })
  await applyShadcn(page, 'dark', 'neutral')
  // These assert requested wrapper states only; browser fullscreen has its own
  // floating-window user-activation test, and is forbidden while embedded.
  for (const [label, modifier] of [['Window maximize', 'maximized'], ['Window minimize', 'minimized'], ['Window fullscreen requested prop', 'fullscreen'], ['Window headless', 'headless'], ['Window disable', 'disabled']] as const) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page.locator('.ods-window')).toHaveClass(new RegExp(`ods-window--${modifier}`))
    if (modifier === 'fullscreen' || modifier === 'maximized') await page.locator('.ods-window').getByRole('button', { name: 'Restore window', exact: true }).click()
    else await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page.locator('.ods-window')).not.toHaveClass(new RegExp(`ods-window--${modifier}`))
  }
})

test('layered and unlayered native consumer paint equivalence with author override', async ({ page, context }) => {
  await page.goto('/conformance.html')
  await applyShadcn(page, 'dark', 'stone')
  const other = await context.newPage()
  await other.goto('/conformance-layered.html')
  await applyShadcn(other, 'dark', 'stone')
  await settle(page)
  await settle(other)
  for (const selector of [native('default-button'), '[data-scheme="dark"] .q-card', '[data-scheme="dark"] .q-field__control', '.ods-window__titlebar']) {
    expect(await paint(other.locator(selector).first())).toEqual(await paint(page.locator(selector).first()))
  }
  // Unlayered consumer variables after either bundle must still win. This is a
  // legitimate consumer token override, not a hand-authored component specimen.
  for (const consumer of [page, other]) {
    await consumer.addStyleTag({ content: '.ods-ui { --ods-card-radius: 20px; }' })
    expect(await computed(consumer, '[data-scheme="dark"]', 'border-top-left-radius')).toBe('20px')
  }
  await other.close()
})
