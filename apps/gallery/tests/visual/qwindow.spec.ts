import { expect, test, type Page } from '@playwright/test'
import { expectGalleryPage, resolvedColor, waitForThemePaint } from './helpers'

async function forceTheme(page: Page, mode: 'light' | 'dark' = 'light', variant: 'win' | 'ink' | 'one' | 'term' = 'win') {
  await page.waitForFunction(() => Boolean((window as unknown as { __odsGallery?: unknown }).__odsGallery))
  await page.evaluate(({ mode, variant }) => {
    const ds = (window as unknown as { __odsGallery: { setMode: (mode: 'light' | 'dark') => void; setVariant: (variant: 'win' | 'ink' | 'one' | 'term') => void } }).__odsGallery
    ds.setMode(mode)
    ds.setVariant(variant)
  }, { mode, variant })
  await expect(page.locator('body')).toHaveClass(new RegExp(`ods-variant-${variant}`))
  await expect(page.locator('body')).toHaveClass(new RegExp(mode === 'dark' ? 'ods-theme-dark' : 'ods-theme-light'))
  await waitForThemePaint(page)
}

async function resolvedBackground(page: Page, value: string) {
  return page.locator('body').evaluate((body, background) => {
    const probe = document.createElement('span')
    probe.style.background = background
    body.append(probe)
    const resolved = getComputedStyle(probe).backgroundColor
    probe.remove()
    return resolved
  }, value)
}

async function resolvedLength(page: Page, value: string) {
  return page.locator('body').evaluate((body, width) => {
    const probe = document.createElement('span')
    probe.style.width = width
    probe.style.position = 'absolute'
    body.append(probe)
    const resolved = parseFloat(getComputedStyle(probe).width)
    probe.remove()
    return resolved
  }, value)
}

test.describe('ODS optional QWindow extension', () => {
  test('One and term window titles align with the body and close icons meet 3:1', async ({ page }) => {
    await page.goto('/#window')
    const shell = page.locator('.ods-window').filter({ hasText: 'ODS window shell' })
    for (const variant of ['one', 'term'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        await forceTheme(page, mode, variant)
        const { contrast, inset } = await shell.evaluate((el) => {
          const title = el.querySelector('.ods-window__title')!
          const body = el.querySelector('.ods-window__body')!
          const bar = el.querySelector('.ods-window__titlebar')!
          const icon = el.querySelector('.ods-window__action--close svg')!
          const ctx = document.createElement('canvas').getContext('2d')!
          const luminance = (color: string) => {
            ctx.fillStyle = color
            ctx.fillRect(0, 0, 1, 1)
            return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).reduce((sum, channel, i) => {
              const s = channel / 255
              return sum + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4)
            }, 0)
          }
          const fg = luminance(getComputedStyle(icon).color)
          const bg = luminance(getComputedStyle(bar).backgroundColor)
          const bodyLeft = body.getBoundingClientRect().left + parseFloat(getComputedStyle(body).paddingLeft)
          return { inset: Math.abs(title.getBoundingClientRect().left - bodyLeft), contrast: (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05) }
        })
        expect.soft(contrast, `${variant}/${mode}: close contrast`).toBeGreaterThanOrEqual(3)
        expect.soft(inset, `${variant}/${mode}: title and body align`).toBeLessThanOrEqual(0.5)
      }
    }
  })

  test('mounts centered, token-sized QWindow chrome with a neutral close action at rest', async ({ page }) => {
    await page.goto('/#window')
    await forceTheme(page)

    await expectGalleryPage(page, 'Window')

    const windowShell = page.locator('.ods-window').filter({ hasText: 'ODS window shell' })
    await expect(windowShell).toBeVisible()
    await expect(windowShell).toHaveClass(/ods-window/)
    await expect(windowShell).toHaveClass(/ods-window--embedded/)

    await expect(windowShell.locator('.ods-window__titlebar')).toBeVisible()
    await expect(windowShell.locator('.ods-window__title')).toContainText('ODS window shell')
    await expect(windowShell.locator('.ods-window__actions')).toBeVisible()
    await expect(windowShell.locator('.ods-window__action--close')).toBeVisible()

    const styles = await windowShell.evaluate((el) => {
      const shell = getComputedStyle(el as Element)
      const windowElement = el as HTMLElement
      const titlebar = getComputedStyle(windowElement.querySelector('.ods-window__titlebar') as Element)
      const title = getComputedStyle(windowElement.querySelector('.ods-window__title') as Element)
      const actionElement = windowElement.querySelector('.ods-window__action') as HTMLElement
      const actionContent = actionElement.querySelector('.q-btn__content') as HTMLElement
      const action = getComputedStyle(actionElement)
      const actionContentStyles = getComputedStyle(actionContent)
      const titlebarElement = windowElement.querySelector('.ods-window__titlebar') as HTMLElement
      const titlebarRect = titlebarElement.getBoundingClientRect()
      const actionRect = actionElement.getBoundingClientRect()
      const actionContentRect = actionContent.getBoundingClientRect()
      const chrome = getComputedStyle(windowElement.querySelector('.ods-window__chrome') as Element)
      const actionSvg = actionElement.querySelector('svg')
      const actionSvgRect = actionSvg?.getBoundingClientRect()
      titlebarElement.style.height = '3rem'
      const consumerTitlebarHeight = getComputedStyle(titlebarElement).height
      titlebarElement.style.height = ''
      windowElement.classList.add('ods-window--disabled')
      const disabledOpacity = getComputedStyle(windowElement).opacity
      windowElement.classList.remove('ods-window--disabled')
      return {
        background: shell.backgroundColor,
        borderRadius: shell.borderRadius,
        titlebarBackground: titlebar.backgroundColor,
        titlebarMinHeight: titlebar.minHeight,
        titlebarHeight: titlebarRect.height,
        actionHeight: actionRect.height,
        actionWidth: actionRect.width,
        actionCenterOffset: Math.abs((actionRect.top + actionRect.height / 2) - (titlebarRect.top + titlebarRect.height / 2)),
        actionContentCenterOffset: Math.abs((actionContentRect.top + actionContentRect.height / 2) - (actionRect.top + actionRect.height / 2)),
        chromePaddingLeft: chrome.paddingLeft,
        chromePaddingRight: chrome.paddingRight,
        consumerTitlebarHeight,
        titleFontSize: title.fontSize,
        titleFontWeight: title.fontWeight,
        actionFontSize: actionContentStyles.fontSize,
        actionHasSvg: Boolean(actionSvg),
        actionSvgWidth: actionSvgRect?.width ?? 0,
        actionSvgHeight: actionSvgRect?.height ?? 0,
        actionTextContent: actionElement.textContent?.trim() ?? '',
        actionMinWidth: action.minWidth,
        actionMinHeight: action.minHeight,
        actionBackground: action.backgroundColor,
        actionColor: action.color,
        compactActionSize: getComputedStyle(document.body).getPropertyValue('--ods-compact-action-size').trim(),
        compactActionIconSize: getComputedStyle(document.body).getPropertyValue('--ods-compact-action-icon-size').trim(),
        disabledOpacity,
      }
    })

    const compactActionSize = await resolvedLength(page, 'var(--ods-compact-action-size)')
    const compactActionIconSize = await resolvedLength(page, 'var(--ods-compact-action-icon-size)')
    const neutralBackground = await resolvedBackground(page, 'transparent')
    const neutralColor = await resolvedColor(page, '--ods-text-muted')

    expect.soft(styles.background, 'ODS QWindow shell receives tokenized surface').not.toBe('rgba(0, 0, 0, 0)')
    expect.soft(parseFloat(styles.borderRadius), 'ODS QWindow shell receives tokenized radius').toBeGreaterThan(0)
    expect.soft(styles.titlebarBackground, 'ODS QWindow titlebar receives tokenized toolbar surface').not.toBe('rgba(0, 0, 0, 0)')
    expect.soft(parseFloat(styles.titlebarMinHeight), 'ODS QWindow titlebar has rendered geometry').toBeGreaterThan(0)
    expect.soft(styles.titlebarHeight, 'ODS titlebar provides symmetric vertical breathing room around compact actions').toBeGreaterThan(styles.actionHeight)
    expect.soft(styles.actionWidth, 'ODS QWindow actions consume the compact action-size token').toBe(compactActionSize)
    expect.soft(styles.actionHeight, 'ODS QWindow actions consume the compact action-size token').toBe(compactActionSize)
    expect.soft(styles.actionCenterOffset, 'ODS QWindow actions are vertically centered in the titlebar').toBeLessThanOrEqual(0.5)
    expect.soft(styles.actionContentCenterOffset, 'ODS QWindow action glyphs are centered in their hit target').toBeLessThanOrEqual(0.5)
    expect.soft(styles.chromePaddingLeft, 'ODS QWindow chrome uses symmetric horizontal titlebar gaps').toBe(styles.chromePaddingRight)
    expect.soft(styles.consumerTitlebarHeight, 'ODS QWindow preserves consumer titlebarStyle geometry').toBe('48px')
    // Display aliases body by default, so a distinct probe stack proves the title reads the display token.
    const probedTitleFamily = await windowShell.locator('.ods-window__title').evaluate((title) => {
      document.body.style.setProperty('--ods-font-family-display', "'ODS Display Probe', serif")
      const family = getComputedStyle(title).fontFamily
      document.body.style.removeProperty('--ods-font-family-display')
      return family
    })
    expect.soft(probedTitleFamily, 'ODS QWindow title uses the display font token').toBe('"ODS Display Probe", serif')
    expect.soft(styles.titleFontSize, 'ODS QWindow title uses compact control typography').toBe('14px')
    expect.soft(styles.titleFontWeight, 'ODS QWindow title keeps semibold emphasis').toBe('600')
    expect.soft(parseFloat(styles.actionFontSize), 'ODS QWindow action glyphs use the compact icon-size token').toBe(compactActionIconSize)
    expect.soft(styles.actionHasSvg, 'ODS QWindow close action renders a Phosphor SVG icon').toBe(true)
    expect.soft(styles.actionTextContent, 'ODS QWindow close action does not render a Unicode text glyph').toBe('')
    expect.soft(styles.actionSvgWidth, 'ODS QWindow close SVG icon has rendered geometry').toBeGreaterThan(0)
    expect.soft(styles.actionSvgHeight, 'ODS QWindow close SVG icon has rendered geometry').toBeGreaterThan(0)
    expect.soft(parseFloat(styles.actionMinWidth), 'ODS QWindow actions use the compact action-size token').toBe(compactActionSize)
    expect.soft(parseFloat(styles.actionMinHeight), 'ODS QWindow actions use the compact action-size token').toBe(compactActionSize)
    expect.soft(styles.actionBackground, 'ODS QWindow close action remains neutral at rest').toBe(neutralBackground)
    expect.soft(styles.actionColor, 'ODS QWindow close action remains neutral at rest').toBe(neutralColor)
    expect.soft(styles.disabledOpacity, 'ODS QWindow disabled state uses the public opacity token').toBe('0.5')

    const activeStyles = await windowShell.evaluate((el) => {
      const shell = el as HTMLElement
      const closeAction = shell.querySelector('.ods-window__action--close') as HTMLElement
      shell.classList.add('ods-window--active', 'ods-window--floating')
      const shellStyles = getComputedStyle(shell)
      const closeStyles = getComputedStyle(closeAction)
      const shellBoxShadow = shellStyles.boxShadow
      const closeBackground = closeStyles.backgroundColor
      const closeColor = closeStyles.color
      shell.classList.remove('ods-window--active', 'ods-window--floating')
      return { shellBoxShadow, closeBackground, closeColor }
    })
    expect.soft(activeStyles.shellBoxShadow, 'Active floating QWindow emphasis uses shell elevation, not destructive color').not.toBe('none')
    expect.soft(activeStyles.closeBackground, 'Active floating QWindow keeps close neutral at rest').toBe(neutralBackground)
    expect.soft(activeStyles.closeColor, 'Active floating QWindow keeps close neutral at rest').toBe(neutralColor)

  })

  test('long body content scrolls inside the window instead of growing past it', async ({ page }) => {
    await page.goto('/#window')
    await forceTheme(page)
    const windowShell = page.locator('.ods-window').filter({ hasText: 'ODS window shell' })
    await expect(windowShell).toBeVisible()

    const metrics = await windowShell.evaluate((el) => {
      const native = el.querySelector('.q-window__body') as HTMLElement
      const body = el.querySelector('.ods-window__body') as HTMLElement
      const filler = document.createElement('div')
      filler.style.height = `${native.clientHeight * 3}px`
      body.append(filler)
      const result = { native: native.getBoundingClientRect().height, body: body.getBoundingClientRect().height, scroll: body.scrollHeight, client: body.clientHeight }
      filler.remove()
      return result
    })
    expect(metrics.body).toBeLessThanOrEqual(metrics.native + 0.5)
    expect(metrics.scroll).toBeGreaterThan(metrics.client)
  })

  test('Ink windows keep the focus-block surface and One windows sit on the transient surface', async ({ page }) => {
    await page.goto('/#window')
    const windowShell = page.locator('.ods-window').filter({ hasText: 'ODS window shell' })
    for (const mode of ['light', 'dark'] as const) {
      for (const [variant, token] of [['ink', '--ods-surface-focus-block'], ['one', '--ods-surface-transient']] as const) {
        await forceTheme(page, mode, variant)
        expect.soft(await windowShell.evaluate((el) => getComputedStyle(el).backgroundColor), `${mode}/${variant} window background`).toBe(await resolvedColor(page, token))
      }
      await forceTheme(page, mode, 'ink')
      expect.soft(await windowShell.locator('.ods-window__titlebar').evaluate((el) => getComputedStyle(el).backgroundColor), `${mode}/ink window titlebar background`).toBe(await resolvedColor(page, '--ods-surface-focus-block'))
    }
  })

  test('close hover and focus use restrained destructive feedback in Fluent light/dark and Term', async ({ page }) => {
    await page.goto('/#window')
    await page.emulateMedia({ reducedMotion: 'reduce' })

    const windowShell = page.locator('.ods-window').filter({ hasText: 'ODS window shell' })
    const closeAction = windowShell.locator('.ods-window__action--close')
    await expect(closeAction).toHaveClass(/(?:^|\s)q-btn(?:\s|$)/)

    for (const [mode, variant] of [['light', 'win'], ['dark', 'win'], ['dark', 'term']] as const) {
      await forceTheme(page, mode, variant)
      await closeAction.hover()

      const hoverStyles = await closeAction.evaluate((el) => {
        const styles = getComputedStyle(el)
        return { hovered: el.matches(':hover'), color: styles.color, background: styles.backgroundColor }
      })
      const negativeSoft = await page.locator('body').evaluate((body) => {
        return getComputedStyle(body).getPropertyValue('--ods-surface-negative-soft').trim()
      })
      const negative = await resolvedColor(page, '--ods-color-negative')
      const negativeSoftBackground = await resolvedBackground(page, negativeSoft)
      await expect.poll(async () => closeAction.evaluate((el) => getComputedStyle(el).color)).toBe(negative)
      await expect.poll(async () => closeAction.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(negativeSoftBackground)
      expect.soft(hoverStyles.hovered, `${variant} close action receives hover state`).toBe(true)
      expect.soft(negativeSoftBackground, `${variant} close action is not a negative tile on hover`).not.toBe(negative)

      await page.mouse.move(0, 0)
      await closeAction.focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Shift+Tab')
      await expect(closeAction).toBeFocused()
      await expect.poll(async () => closeAction.evaluate((el) => getComputedStyle(el).color)).toBe(negative)
      await expect.poll(async () => closeAction.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(negativeSoftBackground)
      await expect.poll(async () => closeAction.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid')
      const focusStyles = await closeAction.evaluate((el) => {
        const styles = getComputedStyle(el)
        return { focused: document.activeElement === el, color: styles.color, background: styles.backgroundColor, outlineStyle: styles.outlineStyle }
      })
      expect.soft(focusStyles.focused, `${variant} close action accepts keyboard focus`).toBe(true)
      expect.soft(focusStyles.color, `${variant} close action retains destructive foreground on focus`).toBe(negative)
      expect.soft(focusStyles.background, `${variant} close action retains negative soft surface on focus`).toBe(negativeSoftBackground)
      expect.soft(focusStyles.outlineStyle, `${variant} close action keeps a visible focus outline`).toBe('solid')
    }
  })

  test('Win contrast edges and native keyboard close survive the optional wrapper', async ({ page }) => {
    for (const mode of ['light', 'dark'] as const) {
      await page.goto('/#window')
      await forceTheme(page, mode)
      const shell = page.locator('.ods-window')
      for (const media of [{ contrast: 'more' }, { contrast: 'no-preference', forcedColors: 'active' }] as const) {
        await page.emulateMedia(media)
        const edge = await shell.evaluate(el => ({ width: getComputedStyle(el).borderTopWidth, color: getComputedStyle(el).borderTopColor }))
        expect(edge.width).toBe('1px')
        expect(edge.color).toBe(await resolvedColor(page, '--ods-stroke-strong'))
      }
      await page.emulateMedia({ contrast: 'no-preference', forcedColors: 'none' })
      const close = shell.locator('.ods-window__action--close')
      await close.focus()
      await page.keyboard.press('Enter')
      await expect(shell).toBeHidden()
    }
  })
})
