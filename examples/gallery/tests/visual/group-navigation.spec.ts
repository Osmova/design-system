import { expect, test, type Locator, type Page } from '@playwright/test'
import { CANONICAL_VARIANTS as ALL_VARIANTS, LEGACY_VARIANTS as CANONICAL_VARIANTS, applyTheme, coarsePointer, customProperty, resolvedColor, type Variant } from './helpers'
import { MODES, byHook, parseColor, distance, isTransparent, contrast, settle, openApps, box, style, focusedText, expandNav } from './apps-helpers'

test.describe('apps', () => {
  test('navigation view keeps nested destinations keyboard reachable', async ({ page }) => {
    await openApps(page)
    await expect(page.locator(byHook('qds-apps-nav-toggle')), 'wide screens start expanded, narrow ones on the rail').toHaveAttribute('aria-expanded', page.viewportSize()!.width > 720 ? 'true' : 'false')
    await expandNav(page)
    const nav = page.getByRole('navigation', { name: 'Operations console' })
    await expect(nav).toBeVisible()
    await expect(nav.locator('[aria-current="page"]'), 'one current page').toHaveCount(1)
    await expect(nav.locator('[aria-current="page"]')).toContainText('Metrics')

    const toggle = page.locator(byHook('qds-apps-nav-toggle'))
    await expect(toggle).toHaveAccessibleName('Collapse navigation')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await toggle.focus()
    const order: string[] = []
    for (let step = 0; step < 8; step++) {
      await page.keyboard.press('Tab')
      order.push(await focusedText(page))
    }
    expect(order, 'Tab walks the tree in reading order').toEqual(['Home', 'Deployments', 'Monitoring', 'Metrics', 'Logs', 'Alerts', 'Members', 'Settings'])

    const group = page.locator(`${byHook('qds-apps-nav-group')} .q-expansion-item__container > .q-item`)
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await nav.locator('[data-nav="logs"]').focus()
    await page.keyboard.press('Enter')
    await expect(nav.locator('[aria-current="page"]'), 'Enter moves the current page').toHaveAttribute('data-nav', 'logs')
    await expect(page.locator(byHook('qds-apps-nav-title'))).toHaveText('Logs')

    await group.focus()
    await page.keyboard.press('Enter')
    await expect(group, 'Enter collapses the nested group').toHaveAttribute('aria-expanded', 'false')
    await expect(nav.locator('[data-nav="logs"]')).toBeHidden()
    await page.keyboard.press('Space')
    await expect(group, 'Space reopens the nested group').toHaveAttribute('aria-expanded', 'true')
  })

  for (const mode of MODES) {
    test(`mini navigation keeps icons centred, named and tooltipped (${mode})`, async ({ page }, testInfo) => {
      await openApps(page, mode)
      const drawer = page.locator(`${byHook('qds-apps-nav-drawer')}`)
      const toggle = page.locator(byHook('qds-apps-nav-toggle'))
      await expandNav(page)
      await toggle.focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('.q-drawer--mini'), 'Enter collapses to the mini rail').toHaveCount(1)
      await expect(toggle).toHaveAccessibleName('Expand navigation')
      await expect(toggle).toHaveAttribute('aria-expanded', 'false')
      await settle(page)
      expect.soft((await box(page.locator('.q-drawer--mini'))).width, 'mini rail is 48px wide').toBeCloseTo(48, 0)

      const items = page.locator('.q-drawer--mini [data-nav]')
      await expect(items).toHaveCount(7)
      const expected = ['Home', 'Deployments', 'Metrics', 'Logs', 'Alerts', 'Members', 'Settings']
      const coarse = await coarsePointer(page)
      for (const [index, item] of (await items.all()).entries()) {
        await expect(item, `${expected[index]} keeps an accessible name`).toHaveAccessibleName(expected[index])
        const geometry = await item.evaluate((element) => {
          const r = element.getBoundingClientRect()
          const icon = element.querySelector('svg')!.getBoundingClientRect()
          const rail = element.closest('.q-drawer')!.getBoundingClientRect()
          return { height: r.height, iconCentre: icon.left + icon.width / 2, railCentre: rail.left + rail.width / 2, width: r.width, railWidth: rail.width }
        })
        if (coarse) expect.soft(geometry.height, `${expected[index]} keeps a touch target`).toBeGreaterThanOrEqual(36)
        else expect.soft(geometry.height, `${expected[index]} is a 36px mini item`).toBeCloseTo(36, 0)
        expect.soft(Math.abs(geometry.iconCentre - geometry.railCentre), `${expected[index]} icon is centred in the rail`).toBeLessThanOrEqual(1)
        expect.soft(geometry.width, `${expected[index]} fits inside the rail`).toBeLessThanOrEqual(geometry.railWidth)
      }

      await expect(page.getByRole('group', { name: 'Monitoring' }).locator('[data-nav]'), 'nested children keep their group').toHaveCount(3)
      const tops = await items.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().top))
      const pitches = tops.slice(1).map((top, index) => top - tops[index])
      expect.soft(Math.max(...pitches) - Math.min(...pitches), `mini items keep an even rhythm (${pitches.map((pitch) => pitch.toFixed(1)).join(', ')})`).toBeLessThanOrEqual(1)
      const itemWidth = (await box(items.first())).width
      expect.soft(itemWidth, 'mini item fills the 48px rail less 4px padding a side (and the drawer border)').toBeGreaterThanOrEqual(38.5)
      expect.soft(itemWidth, 'mini item leaves the rail padding').toBeLessThanOrEqual(40.5)

      const active = drawer.locator('[aria-current="page"]')
      await expect(active).toHaveAttribute('data-nav', 'metrics')
      const rail = await active.evaluate((element) => {
        const before = getComputedStyle(element, '::before')
        return { content: before.content, width: Number.parseFloat(before.width), height: Number.parseFloat(before.height), color: before.backgroundColor }
      })
      expect.soft(rail.content, 'active mini item draws an indicator').not.toBe('none')
      expect.soft(rail.width, 'indicator is a 3px rail').toBeCloseTo(3, 0)
      expect.soft(rail.height, 'indicator is 16px tall').toBeCloseTo(16, 0)
      expect.soft(distance(rail.color, await resolvedColor(page, '--qds-tab-active-rail')), `indicator ${rail.color} uses the accent rail`).toBeLessThanOrEqual(2)

      const tooltip = page.getByRole('tooltip')
      await toggle.focus()
      for (const label of expected) {
        await page.keyboard.press('Tab')
        expect(await focusedText(page), 'Tab reaches every mini destination').toBe(label)
        await expect(tooltip.filter({ hasText: label }), `${label} shows its tooltip on focus`).toBeVisible()
      }

      if (testInfo.project.name === 'desktop') {
        await page.keyboard.press('Shift+Tab')
        await page.mouse.move(0, 0)
        await items.nth(0).hover()
        await expect(tooltip.filter({ hasText: 'Home' }), 'hover shows the tooltip').toBeVisible()
      }
      await items.nth(3).focus()
      await page.keyboard.press('Enter')
      await expect(drawer.locator('[aria-current="page"]'), 'Enter selects in mini mode').toHaveAttribute('data-nav', 'logs')
    })
  }

  for (const mode of MODES) {
    test(`Zen mini navigation marks the current SVG destination (${mode})`, async ({ page }) => {
      await openApps(page, mode, 'zen')
      const drawer = page.locator(byHook('qds-apps-nav-drawer'))
      const toggle = page.locator(byHook('qds-apps-nav-toggle'))
      if (await toggle.getAttribute('aria-expanded') === 'true') await toggle.click()
      await expect(page.locator('.q-drawer--mini')).toHaveCount(1)
      const current = drawer.locator('[aria-current="page"]')
      const assertMark = async (destination: string) => {
        await expect(current).toHaveAttribute('data-nav', destination)
        await expect(current.locator('svg')).toBeVisible()
        await settle(page)
        const mark = await current.evaluate((element) => {
          const rail = getComputedStyle(element, '::before')
          return {
            content: rail.content,
            display: rail.display,
            width: parseFloat(rail.width),
            ink: rail.backgroundColor,
            face: getComputedStyle(element).backgroundColor,
            drawer: getComputedStyle(element.closest('.q-drawer')!).backgroundColor,
          }
        })
        expect(mark.content).toBe('""')
        expect(mark.display).not.toBe('none')
        expect(mark.width).toBeGreaterThanOrEqual(2)
        expect(contrast(mark.ink, mark.face)).toBeGreaterThanOrEqual(3)
        expect(contrast(mark.ink, mark.drawer)).toBeGreaterThanOrEqual(3)
      }
      await assertMark('metrics')
      await drawer.locator('[data-nav="logs"]').click()
      await assertMark('logs')
      const previous = drawer.locator('[data-nav="metrics"]')
      await expect(previous).not.toHaveAttribute('aria-current', 'page')
      expect(await style(previous, 'content', '::before')).toBe('none')
    })
  }

  test('mini navigation retains the focused tooltip after a stale native focusout', async ({ page }) => {
    await openApps(page)
    await expandNav(page)
    await page.locator(byHook('qds-apps-nav-toggle')).click()
    await expect(page.locator('.q-drawer--mini')).toHaveCount(1)
    await settle(page)

    const members = page.locator('.q-drawer--mini [data-nav="members"]')
    const settings = page.locator('.q-drawer--mini [data-nav="settings"]')
    const tooltip = page.getByRole('tooltip').filter({ hasText: /^Settings$/ })
    await members.focus()
    await expect(page.getByRole('tooltip').filter({ hasText: /^Members$/ })).toHaveCSS('opacity', '1')
    await settle(page)
    await settings.focus()
    await expect(settings).toBeFocused()
    await expect(tooltip).toHaveCSS('opacity', '1')
    await settle(page)
    await expect(page.getByRole('tooltip').filter({ hasText: /^Members$/ })).toHaveCount(0)

    // Only focusout reaches QTooltip's delayed native hide; it must not exercise Vue's @blur.
    const retained = await tooltip.evaluate(async (tip) => {
      const owner = document.activeElement
      const previous = document.querySelector('.q-drawer--mini [data-nav="members"]')!
      const duration = Number.parseFloat(getComputedStyle(tip).getPropertyValue('--q-transition-duration'))
      previous.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: owner }))
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
      for (let frame = 0; frame < 2; frame++) await new Promise(requestAnimationFrame)

      // Observe every frame across the native close transition, not just its initially visible tail.
      let frames = 0
      let intact = true
      const start = performance.now()
      do {
        const css = getComputedStyle(tip)
        intact &&= document.activeElement === owner && tip.isConnected &&
          css.opacity === '1' && css.visibility === 'visible' && tip.getBoundingClientRect().height > 0
        frames++
        await new Promise(requestAnimationFrame)
      } while (performance.now() - start <= duration)
      return { intact, frames, duration }
    })
    expect(retained.duration, 'observe the native 300ms close window').toBe(300)
    expect(retained.frames).toBeGreaterThan(1)
    expect(retained.intact, 'Settings stays focused and fully opaque throughout the stale hide').toBe(true)
    await expect(settings).toBeFocused()
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toHaveCSS('opacity', '1')

    // A late blur from the previous owner must likewise leave Settings alone.
    await members.evaluate(async (previous) => {
      previous.dispatchEvent(new FocusEvent('blur', { relatedTarget: document.activeElement }))
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
      for (let frame = 0; frame < 2; frame++) await new Promise(requestAnimationFrame)
    })
    await settle(page)
    await expect(settings).toBeFocused()
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toHaveCSS('opacity', '1')
  })

  for (const variant of ALL_VARIANTS) {
    test(`navigation demo shows every destination without an inner scroll (${variant})`, async ({ page }) => {
      await openApps(page, 'light', variant)
      await expandNav(page)
      const toggle = page.locator(byHook('qds-apps-nav-toggle'))
      for (const state of ['expanded', 'mini'] as const) {
        if (state === 'mini') {
          await toggle.click()
          await expect(page.locator('.q-drawer--mini')).toHaveCount(1)
        }
        await settle(page)
        await expect
          .poll(
            () =>
              page.locator(byHook('qds-apps-nav-drawer')).evaluate((content) => {
                const frame = content.getBoundingClientRect()
                const hidden = [...content.querySelectorAll<HTMLElement>('[data-nav], .q-expansion-item__container > .q-item')]
                  .filter((item) => item.offsetParent !== null)
                  .filter((item) => {
                    const r = item.getBoundingClientRect()
                    return r.top < frame.top - 0.5 || r.bottom > frame.bottom + 0.5
                  })
                return { overflow: content.scrollHeight - content.clientHeight, hidden: hidden.length }
              }),
            `${state} rail fits its frame`,
          )
          .toEqual({ overflow: 0, hidden: 0 })
        await expect(page.locator(`${byHook('qds-apps-nav-drawer')} [data-nav]`), `${state} rail renders every destination`).toHaveCount(7)
      }
    })
  }

  test('a collapsed nav group carries the indicator for its active child, other expanders do not', async ({ page }) => {
    await openApps(page)
    await expandNav(page)
    const rail = (locator: Locator) =>
      locator.evaluate((element) => {
        const before = getComputedStyle(element, '::before')
        return { content: before.content, width: Number.parseFloat(before.width) || 0 }
      })
    const group = page.locator(`${byHook('qds-apps-nav-group')} .q-expansion-item__container > .q-item`)
    const nav = page.getByRole('navigation', { name: 'Operations console' })
    await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('data-nav', 'metrics')

    expect.soft((await rail(group)).content, 'an open group leaves the indicator on the child').toBe('none')
    await group.click()
    await expect(group).toHaveAttribute('aria-expanded', 'false')
    const collapsed = await rail(group)
    expect.soft(collapsed.content, 'a collapsed group shows the indicator for its hidden active child').not.toBe('none')
    expect.soft(collapsed.width, 'the group indicator is the 3px rail').toBeCloseTo(3, 0)

    const incident = page.locator(byHook('qds-apps-expansion-item')).first()
    const header = incident.locator('.q-expansion-item__container > .q-item')
    await expect(header).toHaveAttribute('aria-expanded', 'false')
    await incident.locator('.q-expansion-item__content').evaluate((content) => {
      const active = document.createElement('div')
      active.className = 'q-item q-item--active'
      content.append(active)
    })
    expect.soft((await rail(header)).content, 'a collapsed expander outside navigation draws no indicator').toBe('none')
  })

  for (const mode of MODES) {
    test(`settings subpage tabs are a compact underline tablist (${mode})`, async ({ page }) => {
      await openApps(page, mode)
      const tablist = page.locator(byHook('qds-apps-subpage-tabs'))
      await expect(tablist).toHaveAttribute('role', 'tablist')
      await expect(tablist).toHaveClass(/qds-subpage-tabs/)
      expect.soft(await style(tablist.locator('.q-tabs__content'), 'justify-content'), 'tabs start at the inline start').toBe('flex-start')
      const divider = await style(tablist, 'box-shadow')
      expect.soft(divider, 'the strip draws an inset hairline divider').toMatch(/inset/)
      expect.soft(distance(divider.match(/color\(srgb[^)]*\)|rgba?\([^)]*\)/)?.[0] ?? 'rgba(0, 0, 0, 0)', await resolvedColor(page, '--qds-stroke-divider')), 'the divider uses the divider stroke').toBeLessThanOrEqual(2)
      const panel = page.locator(`${byHook('qds-apps-subpage-panels')} .q-tab-panel`)
      const spaceLg = await page.locator('body').evaluate((body) => {
        const probe = document.createElement('span')
        probe.style.cssText = 'display:block;position:absolute;width:var(--qds-space-lg)'
        body.append(probe)
        const width = probe.getBoundingClientRect().width
        probe.remove()
        return width
      })
      expect.soft(Number.parseFloat(await style(panel, 'padding-top')), 'panels sit one large space below the tabs').toBeCloseTo(spaceLg, 0)
      expect.soft(Number.parseFloat(await style(panel, 'padding-inline-start')), 'panels inset only the card edge room from the tab strip').toBe(4)
      const tabs = tablist.getByRole('tab')
      await expect(tabs).toHaveCount(4)

      const coarse = await coarsePointer(page)
      for (const tab of await tabs.all()) {
        const { height } = await box(tab)
        if (coarse) expect.soft(height, 'coarse tabs keep a touch target').toBeGreaterThanOrEqual(36)
        else expect.soft(height, 'tab row is 36px').toBeCloseTo(36, 0)
        const clipped = await tab.locator('.q-tab__label').evaluate((label) => label.scrollWidth > label.clientWidth + 1)
        expect.soft(clipped, `${await tab.innerText()} label is not clipped`).toBe(false)
      }

      const indicator = async (tab: Locator) =>
        tab.locator('.q-tab__indicator').evaluate((element) => {
          const s = getComputedStyle(element)
          return { opacity: Number(s.opacity), height: element.getBoundingClientRect().height, color: s.backgroundColor === 'rgba(0, 0, 0, 0)' ? s.color : s.backgroundColor, bottom: element.getBoundingClientRect().bottom }
        })
      const active = await indicator(tabs.nth(0))
      const idle = await indicator(tabs.nth(1))
      const tabBottom = (await box(tabs.nth(0))).y + (await box(tabs.nth(0))).height
      expect.soft(active.opacity, 'active underline is visible').toBe(1)
      expect.soft(active.height, 'underline is a thin bar').toBeGreaterThan(0)
      expect.soft(active.height, 'underline stays thin').toBeLessThanOrEqual(4)
      expect.soft(Math.abs(active.bottom - tabBottom), 'underline sits on the tab baseline').toBeLessThanOrEqual(2)
      expect.soft(idle.opacity, 'inactive tabs hide the underline').toBe(0)
      expect.soft(distance(active.color, await resolvedColor(page, '--qds-tab-active-rail')), `underline ${active.color} uses the accent rail`).toBeLessThanOrEqual(2)
      expect.soft(Number(await style(tabs.nth(0), 'font-weight')), 'active label weight').toBeGreaterThanOrEqual(Number(await style(tabs.nth(1), 'font-weight')))
    })
  }

  test('settings subpage scroll arrows never cover a tab label at 393px', async ({ page }) => {
    await openApps(page)
    await page.setViewportSize({ width: 393, height: page.viewportSize()!.height })
    const tablist = page.locator(byHook('qds-apps-subpage-tabs'))
    const tabs = tablist.getByRole('tab')
    // Only the part of each label inside the scroll strip can be covered.
    const measure = () =>
      tablist.evaluate((root) => {
        const content = root.querySelector('.q-tabs__content')!.getBoundingClientRect()
        const arrows = [...root.querySelectorAll('.q-tabs__arrow')]
          .filter((arrow) => {
            const style = getComputedStyle(arrow)
            return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0
          })
          .map((arrow) => arrow.getBoundingClientRect())
        const labels = [...root.querySelectorAll('.q-tab__label')].map((label) => {
          const r = label.getBoundingClientRect()
          return { text: label.textContent, left: Math.max(r.left, content.left), right: Math.min(r.right, content.right), top: r.top, bottom: r.bottom }
        })
        const covered = labels
          .filter((label) => label.right > label.left)
          .filter((label) => arrows.some((arrow) => arrow.left < label.right - 0.5 && arrow.right > label.left + 0.5 && arrow.top < label.bottom && arrow.bottom > label.top))
          .map((label) => label.text)
        const last = labels[labels.length - 1]
        const lastRect = root.querySelector('.q-tab:last-of-type .q-tab__label')!.getBoundingClientRect()
        return { covered, arrows: arrows.length, lastVisible: lastRect.left >= content.left - 0.5 && lastRect.right <= content.right + 0.5 && last.right > last.left }
      })

    await expect.poll(async () => (await measure()).arrows, 'the strip overflows at 393px and shows a scroll arrow').toBeGreaterThan(0)
    expect.soft((await measure()).covered, 'no arrow covers a visible tab label at rest').toEqual([])

    await tabs.first().focus()
    await page.keyboard.press('End')
    await expect(tabs.last()).toBeFocused()
    await expect.poll(async () => (await measure()).lastVisible, 'the last tab label scrolls fully into the strip').toBe(true)
    expect.soft((await measure()).covered, 'no arrow covers a label once scrolled to the end').toEqual([])
  })

  test('settings subpage card keeps room inside the clipping panel', async ({ page }) => {
    for (const mode of MODES) {
      for (const variant of ['win', 'default', 'shadcn', 'term', 'glass'] as Variant[]) {
        await openApps(page, mode, variant)
        const room = await page.locator(byHook('qds-apps-subpage-panels')).evaluate((panels) => {
          const p = panels.getBoundingClientRect()
          const c = panels.querySelector('.q-tab-panel > .qds-settings-group')!.getBoundingClientRect()
          return [c.left - p.left, p.right - c.right, p.bottom - c.bottom]
        })
        for (const side of room) expect.soft(side, `${mode}/${variant} card edge clears the panel clip`).toBeGreaterThanOrEqual(4)
      }
    }
  })

  // 0.12 floats the glass drawer (fde1d71): the material sits inside a transparent gap instead of a border box.
  test('glass docked drawer floats its material inside a transparent gap', async ({ page }) => {
    for (const mode of MODES) {
      await openApps(page, mode, 'glass')
      const drawer = await page.locator('.q-drawer:has(> [data-test="qds-apps-nav-drawer"])').evaluate((element) => {
        const style = getComputedStyle(element)
        const content = element.querySelector('.q-drawer__content')!
        return {
          gapColor: style.borderRightColor,
          gap: parseFloat(style.borderRightWidth) + parseFloat(style.borderLeftWidth),
          drawer: element.getBoundingClientRect().width,
          content: content.getBoundingClientRect().width,
          radius: parseFloat(getComputedStyle(content).borderTopLeftRadius),
        }
      })
      expect.soft(drawer.gapColor, `${mode} gap paints nothing`).toBe('rgba(0, 0, 0, 0)')
      expect.soft(drawer.gap, `${mode} drawer floats inside a gap`).toBeGreaterThan(0)
      expect.soft(drawer.content, `${mode} material fills the drawer inside the gap`).toBeCloseTo(drawer.drawer - drawer.gap, 0)
      expect.soft(drawer.radius, `${mode} floating material is rounded`).toBeGreaterThan(0)
    }
  })

  test('settings subpage tabs follow the tablist keyboard pattern', async ({ page }) => {
    await openApps(page)
    const tablist = page.locator(byHook('qds-apps-subpage-tabs'))
    await expect(tablist).toHaveAccessibleName('Workspace settings')
    const tabs = tablist.getByRole('tab')
    const panel = page.locator(`${byHook('qds-apps-subpage-panels')} .q-tab-panel`)

    await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true')
    await expect(tablist.locator('[tabindex="0"]'), 'only the selected tab is in the tab order').toHaveCount(1)
    await expect(tabs.nth(0)).toHaveAttribute('aria-controls', 'apps-subpage-panel-general')
    await expect(panel).toHaveAttribute('aria-labelledby', 'apps-subpage-tab-general')
    await expect(panel).toHaveAccessibleName('General')

    await tabs.nth(0).focus()
    await page.keyboard.press('ArrowRight')
    await expect(tabs.nth(1), 'ArrowRight moves focus').toBeFocused()
    await page.keyboard.press('Enter')
    await expect(tabs.nth(1), 'Enter selects').toHaveAttribute('aria-selected', 'true')
    await expect(panel, 'panel follows the selection').toHaveAttribute('id', 'apps-subpage-panel-notifications')
    await expect(panel).toHaveAccessibleName('Notifications')
    await expect(panel.getByRole('switch', { name: 'Daily digest' })).toBeVisible()

    await page.keyboard.press('ArrowLeft')
    await expect(tabs.nth(0), 'ArrowLeft moves focus back').toBeFocused()
    await expect(tabs.nth(1), 'focus alone does not change the selection').toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('End')
    await expect(tabs.nth(3), 'End jumps to the last tab').toBeFocused()
    await page.keyboard.press('Space')
    await expect(tabs.nth(3), 'Space selects').toHaveAttribute('aria-selected', 'true')
    await expect(panel).toHaveAttribute('aria-labelledby', 'apps-subpage-tab-advanced')
    await page.keyboard.press('Home')
    await expect(tabs.nth(0), 'Home jumps to the first tab').toBeFocused()

    if (!(await coarsePointer(page))) {
      await tabs.nth(3).focus()
      const ring = await tabs.nth(3).evaluate((tab) => getComputedStyle(tab).outlineStyle)
      expect.soft(ring, 'focused tab shows a ring').not.toBe('none')
    }
  })

  for (const mode of MODES) {
    test(`dense table keeps 32px rows with segmented controls (${mode})`, async ({ page }) => {
      await openApps(page, mode)
      const table = page.locator(byHook('qds-apps-table'))
      const rows = table.locator('tbody tr')
      await expect(rows).toHaveCount(5)
      const coarse = await coarsePointer(page)
      for (const row of await rows.all()) {
        const { height } = await box(row)
        if (coarse) expect.soft(height, 'coarse rows grow for touch').toBeGreaterThanOrEqual(32)
        else expect.soft(height, 'dense row stays 32px with a segmented control inside').toBeCloseTo(32, 0)
      }

      const segmented = table.locator(`tbody ${byHook('qds-apps-table-traffic')}`).first()
      await expect(segmented).toHaveClass(/qds-table-segmented/)
      await expect(segmented).toHaveAccessibleName('Traffic for checkout-api')
      const cell = await box(segmented.locator('xpath=ancestor::td[1]'))
      const control = await box(segmented)
      expect.soft(control.y, 'segmented control sits inside the row').toBeGreaterThanOrEqual(cell.y - 0.5)
      expect.soft(control.y + control.height, 'segmented control fits the row').toBeLessThanOrEqual(cell.y + cell.height + 0.5)
      if (!coarse) expect.soft(control.height, 'segmented control uses the 24px dense size').toBeLessThanOrEqual(24.5)

      const segments = segmented.locator('.q-btn')
      const pressed = segments.and(page.locator('[aria-pressed="true"]'))
      const idle = segments.and(page.locator('[aria-pressed="false"]')).first()
      await expect(pressed).toHaveCount(1)
      const [on, off] = [await style(pressed, 'background-color'), await style(idle, 'background-color')]
      const [onText, offText] = [await style(pressed, 'color'), await style(idle, 'color')]
      expect.soft(distance(on, off) + distance(onText, offText), `selected segment (${on}/${onText}) stands apart from idle (${off}/${offText})`).toBeGreaterThan(40)

      const positions = await segments.evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect()).map(({ left, right, top }) => ({ left, right, top })))
      for (let index = 1; index < positions.length; index++) {
        expect.soft(Math.abs(positions[index].top - positions[0].top), 'segments share a row').toBeLessThanOrEqual(1)
        expect.soft(positions[index].left - positions[index - 1].right, 'segments are joined').toBeLessThanOrEqual(2)
      }
    })
  }

  test('dense table segmented controls operate from the keyboard', async ({ page }) => {
    await openApps(page)
    const filter = page.locator(byHook('qds-apps-table-filter'))
    await expect(filter).toHaveAccessibleName('Filter services')
    const rows = page.locator(`${byHook('qds-apps-table')} tbody tr`)
    await filter.getByRole('button', { name: 'Needs attention' }).focus()
    await page.keyboard.press('Enter')
    await expect(filter.getByRole('button', { name: 'Needs attention' })).toHaveAttribute('aria-pressed', 'true')
    await expect(rows, 'filter narrows the rows').toHaveCount(2)
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Space')
    await expect(filter.getByRole('button', { name: 'Healthy' }), 'Space selects the previous segment').toHaveAttribute('aria-pressed', 'true')
    await expect(rows).toHaveCount(3)

    const traffic = page.locator(`tbody ${byHook('qds-apps-table-traffic')}`).first()
    await traffic.getByRole('button', { name: 'Green' }).focus()
    await page.keyboard.press('Enter')
    await expect(traffic.getByRole('button', { name: 'Green' })).toHaveAttribute('aria-pressed', 'true')
    await expect(traffic.getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'false')
    if (!(await coarsePointer(page))) {
      expect.soft(await traffic.getByRole('button', { name: 'Green' }).evaluate((button) => getComputedStyle(button).outlineStyle), 'focused segment shows a ring').not.toBe('none')
    }
  })

  for (const mode of MODES) {
    test(`expansion headers fill subtly on hover and when expanded (${mode})`, async ({ page }, testInfo) => {
      await openApps(page, mode)
      const header = page.locator(`${byHook('qds-apps-expansion-item')} .q-expansion-item__container > .q-item`).first()
      const hoverLayer = await resolvedColor(page, '--qds-state-hover')
      const fill = () => style(header, 'background-color')
      const rest = await fill()
      expect.soft(isTransparent(rest), `rest header ${rest} is clear`).toBe(true)

      if (testInfo.project.name === 'desktop') {
        await header.hover()
        await expect.poll(async () => isTransparent(await fill()), 'hover fills the header').toBe(false)
        await expect.poll(fill, 'hover settles on the subtle state layer').toBe(hoverLayer)
        expect.soft(parseColor(hoverLayer)[3], `hover layer ${hoverLayer} stays translucent`).toBeLessThan(0.25)
        await page.mouse.move(0, 0)
      }

      await header.focus()
      await page.keyboard.press('Enter')
      await expect(header, 'Enter expands').toHaveAttribute('aria-expanded', 'true')
      await expect(page.locator(byHook('qds-apps-expansion-item')).first().locator('.q-expansion-item__content')).toBeVisible()
      await page.mouse.move(0, 0)
      await settle(page)
      await expect.poll(fill, 'expanded header rests on the state layer').toBe(hoverLayer)
      if (testInfo.project.name === 'desktop') {
        await header.hover()
        await expect.poll(() => style(header, 'background-image'), 'hovering an expanded header stacks a second layer').not.toBe('none')
        await page.mouse.move(0, 0)
        await header.focus()
      }
      await page.keyboard.press('Space')
      await expect(header, 'Space collapses').toHaveAttribute('aria-expanded', 'false')
    })
  }

  test('list-detail collapses to one pane and restores focus on narrow screens', async ({ page }) => {
    await openApps(page)
    const screen = page.locator(byHook('qds-apps-list-detail'))
    const master = page.locator(byHook('qds-apps-list-detail-master'))
    const pane = page.locator(byHook('qds-apps-list-detail-pane'))
    const items = master.locator('.q-item')
    await expect(items).toHaveCount(5)
    await expect(page.getByRole('group', { name: 'Services', exact: true }).getByRole('button'), 'master rows are interactive').toHaveCount(5)

    if (page.viewportSize()!.width > 720) {
      await expect(pane).toHaveAccessibleName('checkout-api')
      await expect(master).toBeVisible()
      await expect(pane).toBeVisible()
      const [m, d] = [await box(master), await box(pane)]
      expect.soft(d.x, 'detail sits beside the list').toBeGreaterThanOrEqual(m.x + m.width - 1)
      await items.nth(1).focus()
      await page.keyboard.press('Enter')
      await expect(items.nth(1)).toHaveAttribute('aria-current', 'true')
      await expect(pane).toHaveAccessibleName('search-indexer')
      await expect(page.locator(byHook('qds-apps-list-detail-back'))).toBeHidden()
      await page.setViewportSize({ width: 393, height: page.viewportSize()!.height })
      await expect(pane, 'an open selection keeps the detail pane on narrow screens').toBeVisible()
      await expect(master).toBeHidden()
      await page.locator(byHook('qds-apps-list-detail-back')).click()
    }

    await expect(master, 'narrow screens start on the list').toBeVisible()
    await expect(pane).toBeHidden()
    await items.nth(3).focus()
    await page.keyboard.press('Enter')
    await expect(master).toBeHidden()
    await expect(pane).toBeVisible()
    await expect(pane.getByRole('heading', { name: 'media-proxy' }), 'focus moves to the detail heading').toBeFocused()
    await expect(pane.getByText('Down')).toBeVisible()

    await page.locator(byHook('qds-apps-list-detail-back')).click()
    await expect(master).toBeVisible()
    await expect(items.nth(3), 'focus returns to the opened item').toBeFocused()
    await expect(items.nth(3)).toHaveAttribute('aria-current', 'true')
    expect.soft(await screen.evaluate((element) => element.scrollWidth - element.clientWidth), 'screen does not overflow').toBeLessThanOrEqual(0)
  })

})

test.describe('base navigation anatomy', () => {
  for (const mode of MODES) {
    test(`tabs, pagination, table and breadcrumbs follow the shared base (${mode})`, async ({ page }) => {
      await page.goto(`./#components?embed=1&preview=base&mode=${mode}`)
      await expect(page.locator('body')).not.toHaveClass(/qds-variant-/)
      await settle(page)
      const coarse = await coarsePointer(page)

      const tabs = page.locator('[data-test="qds-tabs-horizontal"]')
      expect.soft(distance(await style(tabs.locator('.q-tabs__content'), 'background-color'), await resolvedColor(page, '--qds-segmented-track-bg')), 'tabs sit on the segmented track').toBeLessThanOrEqual(2)
      const active = tabs.locator('.q-tab--active')
      expect.soft(distance(await style(active, 'background-color'), await resolvedColor(page, '--qds-segmented-thumb-bg')), 'active tab is the raised thumb').toBeLessThanOrEqual(2)
      expect.soft(await style(active, 'box-shadow'), 'active thumb casts a small shadow').not.toBe('none')
      expect.soft(await style(active.locator('.q-tab__indicator'), 'display'), 'the active tab carries the rounded bar').toBe('block')
      if (!coarse) expect.soft((await box(active)).height, 'trigger is the 36px list less its 3px padding').toBeCloseTo(30, 0)

      const pagination = page.locator('[data-test="qds-pagination"]')
      const current = pagination.locator('.q-btn[aria-current="page"]')
      expect.soft(distance(await style(current, 'background-color'), await resolvedColor(page, '--qds-state-selected')), 'current page is an accent fill').toBeLessThanOrEqual(2)
      expect.soft(Number(await style(current, 'font-weight')), 'current page is medium weight').toBe(500)
      if (!coarse) expect.soft((await box(current)).height, 'page items are the 32px sm control').toBeCloseTo(32, 0)

      const muted = await resolvedColor(page, '--qds-fg-muted')
      const table = page.locator('[data-test="qds-table-regular"]')
      const head = table.locator('thead th').first()
      expect.soft(distance(await style(head, 'color'), muted), 'table headers are muted').toBeLessThanOrEqual(2)
      expect.soft(Number(await style(head, 'font-weight')), 'table headers are medium weight').toBe(500)
      expect.soft(Number.parseFloat(await style(table.locator('tbody td').nth(1), 'padding-inline-start')), 'cells pad 12px inline').toBeCloseTo(12, 0)

      await page.goto(`./#forms?embed=1&preview=base&mode=${mode}`)
      await settle(page)
      const crumbs = page.locator('.q-breadcrumbs').first()
      const last = crumbs.locator('.q-breadcrumbs--last > .q-breadcrumbs__el')
      expect.soft(distance(await style(crumbs.locator('.q-breadcrumbs__separator').first(), 'color'), await resolvedColor(page, '--qds-fg-muted')), 'separators are muted').toBeLessThanOrEqual(2)
      expect.soft(distance(await style(last, 'color'), await resolvedColor(page, '--qds-fg-default')), 'the current crumb is foreground').toBeLessThanOrEqual(2)
      expect.soft(Number(await style(last, 'font-weight')), 'the current crumb stays regular').toBe(400)
    })

    test(`drawer navigation rows fill and carry the rounded bar (${mode})`, async ({ page }) => {
      await page.goto(`./#components?embed=1&preview=base&mode=${mode}`)
      await settle(page)
      const drawer = page.locator('.q-drawer:has(> [data-test="qds-drawer"])')
      expect.soft(distance(await style(drawer, 'background-color'), await resolvedColor(page, '--qds-sidebar-bg')), 'drawer uses the sidebar surface').toBeLessThanOrEqual(2)
      const item = drawer.locator('.q-item').first()
      expect.soft(Number.parseFloat(await style(item, 'border-top-left-radius')), 'rows keep the item radius').toBeGreaterThan(0)
      const active = drawer.locator('.q-item--active, [aria-current="page"]').first()
      await expect(active).toHaveCount(1)
      expect.soft(await style(active, 'content', '::before'), 'the selection carries the bar').not.toBe('none')
      expect.soft(distance(await style(active, 'background-color'), await resolvedColor(page, '--qds-state-selected')), 'selection is an accent fill').toBeLessThanOrEqual(2)
      expect.soft(Number(await style(active, 'font-weight')), 'selection is medium weight').toBe(500)
    })
  }

  test('settings subpage tabs keep the line style on the base', async ({ page }) => {
    await page.goto('./#apps?embed=1&preview=base&mode=light')
    await settle(page)
    const tablist = page.locator(byHook('qds-apps-subpage-tabs'))
    expect.soft(isTransparent(await style(tablist.locator('.q-tabs__content'), 'background-color')), 'line tabs have no track').toBe(true)
    const indicator = tablist.locator('.q-tab--active .q-tab__indicator')
    expect.soft(Number(await style(indicator, 'opacity')), 'active underline is visible').toBe(1)
    expect.soft((await box(indicator)).width, 'the underline is a short centred mark').toBeCloseTo(24, 0)
  })
})

test.describe('active indicator bar', () => {
  const radius = (value: string) => Number.parseFloat(value)
  const bar = (page: Page, selector: string, pseudo?: string) =>
    page.locator(selector).first().evaluate((element, args) => {
      const css = getComputedStyle(element, args.pseudo)
      return { display: css.display, radius: css.borderTopLeftRadius, background: css.backgroundColor, width: css.width, height: css.height }
    }, { pseudo })

  for (const mode of MODES) {
    test(`tabs and the active navigation item draw a rounded bar, shadcn keeps its own look (${mode})`, async ({ page }) => {
      await page.goto('./#components')
      await applyTheme(page, mode, 'default')
      const thickness = Number.parseFloat(await customProperty(page, '--qds-indicator-thickness')) * 16
      const horizontal = await bar(page, '[data-test="qds-tabs-horizontal"] .q-tab--active .q-tab__indicator')
      expect.soft(horizontal.display, 'horizontal bar is drawn').toBe('block')
      expect.soft(radius(horizontal.radius), 'horizontal bar has pill ends').toBeGreaterThan(0)
      expect.soft(Number.parseFloat(horizontal.height), 'horizontal bar uses the indicator thickness').toBeCloseTo(thickness, 1)
      const vertical = page.locator('[data-test="qds-tabs-vertical"] .q-tab--active')
      const verticalBar = await bar(page, '[data-test="qds-tabs-vertical"] .q-tab--active .q-tab__indicator')
      expect.soft(radius(verticalBar.radius), 'vertical bar has pill ends').toBeGreaterThan(0)
      expect.soft(Number.parseFloat(verticalBar.width), 'vertical bar uses the indicator thickness').toBeCloseTo(thickness, 1)
      const edge = (await box(vertical.locator('.q-tab__indicator'))).x - (await box(vertical)).x
      expect.soft(edge, 'vertical bar sits on the inline-start edge').toBeLessThanOrEqual(1)

      await openApps(page, mode, 'default')
      await expandNav(page)
      const item = await bar(page, `${byHook('qds-apps-nav-drawer')} [aria-current="page"]`, '::before')
      expect.soft(radius(item.radius), 'navigation bar has pill ends').toBeGreaterThan(0)
      expect.soft(isTransparent(item.background), 'navigation bar is painted').toBe(false)
      expect.soft(Number.parseFloat(item.width), 'navigation bar uses the indicator thickness').toBeCloseTo(thickness, 1)

      await page.goto('./#components')
      await applyTheme(page, mode, 'shadcn')
      expect.soft((await bar(page, '[data-test="qds-tabs-horizontal"] .q-tab--active .q-tab__indicator')).display, 'shadcn draws no tab bar').toBe('none')
      await openApps(page, mode, 'shadcn')
      await expandNav(page)
      const shadcnItem = await bar(page, `${byHook('qds-apps-nav-drawer')} [aria-current="page"]`, '::before')
      expect.soft(isTransparent(shadcnItem.background), 'shadcn paints no navigation bar').toBe(true)
    })
  }
})
