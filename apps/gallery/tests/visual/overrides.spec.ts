import { expect, test } from '@playwright/test'
import { ODS_TOKENS } from '../../../../packages/quasar/src/tokens'
import { applyTheme, waitForThemePaint, LEGACY_VARIANTS as CANONICAL_VARIANTS, coarsePointer, computed, customProperty, MATRIX_VARIANTS, resolvedColor, resolvedShadow, type Mode, type LegacyVariant as Variant } from './helpers'

type Rgba = readonly [number, number, number, number]

function contrast(first: Rgba, second: Rgba) {
  const luminance = ([red, green, blue]: Rgba) => {
    const channel = (value: number) => {
      const normalized = value / 255
      return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)
  }
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

function parseColor(value: string): Rgba {
  const channels = value.match(/[\d.]+/g)?.map(Number)
  if (!channels || channels.length < 3) throw new Error(`Expected an RGB color, received ${value}`)
  const scale = value.startsWith('color(srgb') ? 255 : 1
  return [channels[0] * scale, channels[1] * scale, channels[2] * scale, channels[3] ?? 1]
}

function composite(foreground: Rgba, backdrop: Rgba): Rgba {
  const alpha = foreground[3] + backdrop[3] * (1 - foreground[3])
  return [
    (foreground[0] * foreground[3] + backdrop[0] * backdrop[3] * (1 - foreground[3])) / alpha,
    (foreground[1] * foreground[3] + backdrop[1] * backdrop[3] * (1 - foreground[3])) / alpha,
    (foreground[2] * foreground[3] + backdrop[2] * backdrop[3] * (1 - foreground[3])) / alpha,
    alpha,
  ]
}

async function renderedContrast(page: Parameters<typeof computed>[0], selector: string, backdropSelector: string) {
  let previous: string | undefined
  let connectedPaint: { foreground: string; background: string; backdrop: string } | undefined
  await expect.poll(async () => {
    const snapshot = await page.evaluate(({ selector, backdropSelector }) => {
      const element = document.querySelector(selector)
      const backdrop = element?.closest(backdropSelector) ?? document.querySelector(backdropSelector)
      if (!element?.isConnected || !backdrop?.isConnected) return null
      const style = getComputedStyle(element)
      const paint = { foreground: style.color, background: style.backgroundColor, backdrop: getComputedStyle(backdrop).backgroundColor }
      return element.isConnected && backdrop.isConnected && Object.values(paint).every(Boolean) ? paint : null
    }, { selector, backdropSelector })
    if (!snapshot) { previous = undefined; connectedPaint = undefined; return false }
    const key = JSON.stringify(snapshot)
    const stable = key === previous
    previous = key
    if (stable) connectedPaint = snapshot
    return stable
  }, { message: `${selector} has connected, atomically sampled settled paint` }).toBe(true)
  const { foreground, background, backdrop } = connectedPaint!
  return contrast(parseColor(foreground), composite(parseColor(background), parseColor(backdrop)))
}

async function renderedBoundaryContrast(page: Parameters<typeof computed>[0], selector: string, backdropSelector: string) {
  const [border, backdrop] = await Promise.all([
    computed(page, selector, 'border-top-color'),
    computed(page, backdropSelector, 'background-color'),
  ])
  const parsedBackdrop = parseColor(backdrop)
  return contrast(composite(parseColor(border), parsedBackdrop), parsedBackdrop)
}

const INK_SHADE = /^rgb\([^)]*\) 3px 4px 0px 0px$/
const EXPECTED: Record<Mode, Record<Variant, { surface: string; primary: string; controlRadius: string; cardRadius: string }>> = {
  light: {
    win: { surface: '#ffffff', primary: 'rgb(0, 95, 184)', controlRadius: '4px', cardRadius: '8px' },
    ink: { surface: '#fbfaf7', primary: 'rgb(42, 43, 45)', controlRadius: '10px', cardRadius: '14px' },
    one: { surface: '#ffffff', primary: 'rgb(27, 95, 207)', controlRadius: '14px', cardRadius: '24px' },
    term: { surface: '#f8f6f0', primary: 'rgb(252, 196, 13)', controlRadius: '6px', cardRadius: '10px' },
  },
  dark: {
    win: { surface: '#292929', primary: 'rgb(96, 205, 255)', controlRadius: '4px', cardRadius: '8px' },
    ink: { surface: '#232322', primary: 'rgb(230, 228, 222)', controlRadius: '10px', cardRadius: '14px' },
    one: { surface: '#1a1a1a', primary: 'rgb(47, 111, 220)', controlRadius: '14px', cardRadius: '24px' },
    term: { surface: '#141412', primary: 'rgb(252, 196, 13)', controlRadius: '6px', cardRadius: '10px' },
  },
}

test.describe('ODS override gate', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const variant of MATRIX_VARIANTS) {
      test(`${mode} / ${variant} renders the catalog family with its resolved system`, async ({ page }) => {
        await page.goto('/#components')
        await applyTheme(page, mode, variant)
        const expected = EXPECTED[mode][variant]
        const panel = '.q-tab-panel'

        expect.soft(await customProperty(page, '--ods-surface-0'), 'surface token tracks the requested mode and variant').toBe(expected.surface)
        expect.soft(await resolvedColor(page, '--ods-color-primary'), 'primary color resolves from source tokens').toBe(expected.primary)
        expect.soft(await customProperty(page, '--ods-radius-control'), 'control radius token tracks the variant').toBe(expected.controlRadius)
        expect.soft(await computed(page, `${panel} .q-card`, 'border-radius'), 'QCard consumes the resolved card radius').toBe(expected.cardRadius)
        expect.soft(await computed(page, `${panel} .q-field--outlined .q-field__control`, 'border-radius'), 'QField consumes the resolved control geometry').toBe(variant === 'one' ? '18px' : variant === 'ink' ? '8px 8px 2px 2px' : expected.controlRadius)
        expect.soft(await computed(page, `${panel} .q-card`, 'background-color'), 'QCard has a rendered surface').not.toBe('rgba(0, 0, 0, 0)')
        // Ink sheets have no outline: tone and a hard pencil shade part them from the page.
        const cardBorderStyle = await computed(page, `${panel} .q-card`, 'border-top-style')
        expect.soft(cardBorderStyle, `${variant} card boundary style`).toBe(variant === 'ink' ? 'none' : 'solid')
        expect.soft(await computed(page, `${panel} .q-card`, 'border-top-width'), `${variant} card boundary width`).toBe(variant === 'ink' ? '0px' : '1px')
        const cardBorderColor = await computed(page, `${panel} .q-card`, 'border-top-color')
        if (variant === 'one') expect.soft(cardBorderColor, 'One blocks separate by tone and roundness, not a stroke').toBe('rgba(0, 0, 0, 0)')
        else expect.soft(cardBorderColor, `${variant} card boundary has a non-transparent color`).not.toBe('rgba(0, 0, 0, 0)')

        if (variant === 'win') {
          expect.soft(await computed(page, `${panel} .q-card`, 'backdrop-filter'), 'Fluent content has no blur').toBe('none')
          expect.soft(await computed(page, `${panel} .q-card`, 'box-shadow'), 'Fluent card is a flat Win11 layer').toBe('none')
          expect.soft(await computed(page, `${panel} .q-card`, 'border-top-color'), 'Fluent card stroke is the card stroke token').toBe(await resolvedColor(page, '--ods-card-stroke'))
        }
        if (variant === 'ink') {
          expect.soft(await resolvedColor(page, '--ods-surface-negative-soft'), 'Ink role washes are one neutral tint').toBe(mode === 'light' ? 'rgb(230, 229, 224)' : 'rgb(56, 56, 55)')
          expect.soft(await computed(page, `${panel} .q-card`, 'backdrop-filter'), 'Ink content has no blur').toBe('none')
          expect.soft(await computed(page, `${panel} .q-card`, 'box-shadow'), 'Ink sheets sit on a hard, unblurred shade').toMatch(INK_SHADE)
          expect.soft(await computed(page, `${panel} .q-card`, 'background-color'), 'Ink card is a paper sheet').toBe(await resolvedColor(page, '--ods-surface-0'))
          expect.soft(await computed(page, `${panel} .ods-display`, 'font-family'), 'Ink display titles use the print face').toMatch(/^"?Literata/)
        }
        if (variant === 'one') {
          expect.soft(await customProperty(page, '--ods-surface-focus-block'), 'One focus-block token differs by mode').toBe(mode === 'light' ? '#efefef' : '#242424')
          expect.soft(await customProperty(page, '--ods-button-padding-inline'), 'One button padding token is emitted').toBe('1rem')
          expect.soft(await customProperty(page, '--ods-button-dense-min-height'), 'One dense button size token is emitted').toBe('2.5rem')
          expect.soft(await customProperty(page, '--ods-button-dense-padding-inline'), 'One dense button padding token is emitted').toBe('.875rem')
          expect.soft(await customProperty(page, '--ods-button-round-size'), 'One round button size token is emitted').toBe('2.75rem')
          expect.soft(await customProperty(page, '--ods-field-label-size'), 'One field label token is emitted').toBe('.8125rem')
          expect.soft(await computed(page, `${panel} .q-btn--unelevated:not(.q-btn--dense)`, 'min-height'), 'One controls meet 44px touch target').toBe('44px')
          expect.soft(await computed(page, `${panel} .q-card`, 'background-color'), 'One groups content on an opaque block surface').toBe(await resolvedColor(page, '--ods-surface-0'))
        }
      })
    }
  }

  test('Term focused regression preserves compact uppercase monospace contrast', async ({ page }) => {
    await page.goto('/#components')
    await applyTheme(page, 'dark', 'term')
    const panel = '.q-tab-panel'
    expect.soft(await customProperty(page, '--ods-font-family'), 'Term font token').toContain('ui-monospace')
    expect.soft(await computed(page, `${panel} .q-btn--unelevated:not(.q-btn--dense, .q-btn--no-uppercase)`, 'text-transform'), 'Term controls uppercase').toBe('uppercase')
    expect.soft(await computed(page, `${panel} .q-btn--unelevated:not(.q-btn--dense)`, 'min-height'), 'Term keeps its fine height and meets the base coarse minimum').toBe((await coarsePointer(page)) ? '48px' : '32px')
    expect.soft(await computed(page, `${panel} .q-card`, 'background-color'), 'Term card has visible contrast surface').not.toBe(await resolvedColor(page, '--ods-text-strong'))
  })

  test('semantic solid foregrounds resolve for every scheme and role', async ({ page }) => {
    await page.goto('/#components')
    const roles = ['primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info'] as const

    for (const mode of ['light', 'dark'] as const) {
      for (const variant of ['win', 'ink', 'one', 'term'] as const) {
        await applyTheme(page, mode, variant)
        const roleStyles = await page.evaluate((roles) => {
          const resolve = (property: string, declaration: 'backgroundColor' | 'color') => {
            const probe = document.createElement('span')
            probe.style[declaration] = `var(${property})`
            document.body.append(probe)
            const value = getComputedStyle(probe)[declaration]
            probe.remove()
            return value
          }
          const contrast = (fill: string, foreground: string) => {
            const luminance = (color: string) => {
              const channels = color.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? []
              const [red, green, blue] = channels.map((channel) => {
                const value = channel / 255
                return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
              })
              return 0.2126 * red + 0.7152 * green + 0.0722 * blue
            }
            const [lighter, darker] = [luminance(fill), luminance(foreground)].sort((a, b) => b - a)
            return (lighter + 0.05) / (darker + 0.05)
          }

          return roles.map((role) => {
            const action = document.createElement('button')
            action.className = `q-btn ods-solid bg-${role}`
            document.body.append(action)
            const actionStyles = getComputedStyle(action)
            const result = {
              role,
              fillToken: resolve(`--ods-color-${role}`, 'backgroundColor'),
              foregroundToken: resolve(`--ods-text-on-${role}`, 'color'),
              actionFill: actionStyles.backgroundColor,
              actionForeground: actionStyles.color,
            }
            action.remove()
            return { ...result, contrast: contrast(result.fillToken, result.foregroundToken) }
          })
        }, roles)

        for (const role of roleStyles) {
          expect.soft(role.fillToken, `${mode} ${variant} ${role.role} fill token resolves`).not.toBe('rgba(0, 0, 0, 0)')
          expect.soft(role.foregroundToken, `${mode} ${variant} ${role.role} foreground token resolves`).not.toBe('rgba(0, 0, 0, 0)')
          // Ink has no colour fills: only primary is solid; the other roles are paper patterns labelled in their own ink.
          if (variant === 'ink' && role.role !== 'primary') {
            expect.soft(role.actionForeground, `${mode} ink ${role.role} label is drawn in the role ink`).toBe(role.fillToken)
            continue
          }
          expect.soft(role.actionFill, `${mode} ${variant} ${role.role} solid action uses its fill`).toBe(role.fillToken)
          expect.soft(role.actionForeground, `${mode} ${variant} ${role.role} solid action uses its foreground`).toBe(role.foregroundToken)
          expect.soft(role.contrast, `${mode} ${variant} ${role.role} fill and foreground meet text contrast`).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })

  test('semantic foreground utilities match their on-fill tokens in term and ink modes', async ({ page }) => {
    await page.goto('/#tokens')
    const roles = ['solid', 'primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info'] as const

    for (const mode of ['light', 'dark'] as const) {
      for (const variant of ['term', 'ink'] as const) {
        await applyTheme(page, mode, variant)
        await expect(page.locator('[data-test="qds-semantic-foreground-utilities"]')).toBeVisible()

        for (const role of roles) {
          const fixture = page.locator(`[data-test="qds-semantic-foreground-${role}"]`)
          await expect(fixture, `${mode}/${variant} ${role} utility fixture is visible`).toBeVisible()
          await expect(fixture, `${mode}/${variant} ${role} utility class is public`).toHaveClass(new RegExp(`ods-text-on-${role}`))
          expect.soft(
            await computed(page, `[data-test="qds-semantic-foreground-${role}"]`, 'color'),
            `${mode}/${variant} ${role} utility uses its semantic foreground`,
          ).toBe(await resolvedColor(page, `--ods-text-on-${role}`))
        }
      }
    }
  })

  test('semantic text, muted text, tonal badges, active items, and primary button variants retain AA contrast across the mode and variant matrix', async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto('/#tokens')
    const roles = ['primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info'] as const
    const buttonVariants = ['outline', 'flat', 'standard', 'tonal', 'solid'] as const
    const neutralBadgeVariants = ['tonal', 'outline'] as const

    for (const mode of ['light', 'dark'] as const) {
      for (const variant of ['win', 'ink', 'one', 'term'] as const) {
        await applyTheme(page, mode, variant)
        await page.waitForTimeout(250)
        await expect(page.locator('[data-test="qds-semantic-contrast-fixtures"]')).toBeVisible()

        for (const role of roles) {
          expect.soft(
            await renderedContrast(page, `[data-test="qds-semantic-text-${role}"]`, `[data-test="qds-semantic-text-surface-${role}"]`),
            `${mode}/${variant} ${role} semantic text reaches AA contrast`,
          ).toBeGreaterThanOrEqual(4.5)
          expect.soft(
            await renderedContrast(page, `[data-test="qds-tonal-badge-${role}"]`, '[data-test="qds-tonal-badge-surface"]'),
            `${mode}/${variant} ${role} tonal badge reaches AA contrast`,
          ).toBeGreaterThanOrEqual(4.5)
        }

        for (const badge of neutralBadgeVariants) {
          expect.soft(
            await renderedContrast(page, `[data-test="qds-neutral-badge-${badge}"]`, '[data-test="qds-neutral-badge-surface"]'),
            `${mode}/${variant} neutral ${badge} badge reaches AA contrast`,
          ).toBeGreaterThanOrEqual(4.5)
          if (badge === 'outline') {
            expect.soft(
              await renderedBoundaryContrast(page, `[data-test="qds-neutral-badge-${badge}"]`, '[data-test="qds-neutral-badge-surface"]'),
              `${mode}/${variant} neutral outline badge boundary reaches contrast guidance`,
            ).toBeGreaterThanOrEqual(3)
          } else {
            const tintBorder = variant === 'one' || variant === 'term'
              ? 'rgba(0, 0, 0, 0)'
              : await resolvedColor(page, '--ods-stroke-default')
            expect.soft(
              await computed(page, `[data-test="qds-neutral-badge-${badge}"]`, 'border-top-width'),
              `${mode}/${variant} neutral tint badge keeps a 1px border`,
            ).toBe('1px')
            expect.soft(
              await computed(page, `[data-test="qds-neutral-badge-${badge}"]`, 'border-top-color'),
              `${mode}/${variant} neutral tint badge border color`,
            ).toBe(tintBorder)
          }
        }

        for (const surface of [0, 1, 2, 3] as const) {
          expect.soft(
            await renderedContrast(page, `[data-test="qds-muted-text-${surface}"]`, `[data-test="qds-muted-text-surface-${surface}"]`),
            `${mode}/${variant} muted text on surface ${surface} reaches AA contrast`,
          ).toBeGreaterThanOrEqual(4.5)
        }

        for (const button of buttonVariants) {
          expect.soft(
            await renderedContrast(page, `[data-test="qds-button-${button}-primary"]`, '[data-test="qds-button-contrast-surface"]'),
            `${mode}/${variant} primary ${button} button reaches AA contrast`,
          ).toBeGreaterThanOrEqual(4.5)
        }
        expect.soft(
          await computed(page, '[data-test="qds-button-solid-primary"]', 'color'),
          `${mode}/${variant} primary solid button retains its on-fill foreground`,
        ).toBe(await resolvedColor(page, '--ods-text-on-primary'))

        expect.soft(
          await renderedContrast(page, '[data-test="qds-active-item"]', '[data-test="qds-active-item-surface"]'),
          `${mode}/${variant} active item reaches AA contrast`,
        ).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  test('public token inventory is exactly the set of fallback/default layer emissions', async ({ page }) => {
    await page.goto('/')
    const emittedTokens = await page.evaluate(() => {
      const tokens = new Set<string>()
      const visit = (rules: CSSRuleList, withinTokenLayer = false) => {
        for (const rule of rules) {
          const groupingRule = rule as CSSRule & { cssRules?: CSSRuleList; name?: string }
          const inTokenLayer = withinTokenLayer || groupingRule.name === 'ods.tokens'
          if (inTokenLayer && rule instanceof CSSStyleRule) {
            for (const property of rule.style) {
              if (property.startsWith('--ods-')) tokens.add(property)
            }
          }
          if (groupingRule.cssRules) visit(groupingRule.cssRules, inTokenLayer)
        }
      }
      for (const stylesheet of document.styleSheets) {
        try {
          visit(stylesheet.cssRules)
        } catch {
          // Ignore inaccessible third-party stylesheets; package styles are same-origin.
        }
      }
      return [...tokens].sort()
    })

    expect(new Set(ODS_TOKENS).size, 'ODS_TOKENS has no duplicate public names').toBe(ODS_TOKENS.length)

    const sortedInventory = [...ODS_TOKENS].sort()
    expect(sortedInventory, 'ODS_TOKENS matches fallback/default layer emission exactly').toEqual(emittedTokens)
  })

  test('horizontal card header round action retains its tokenized end inset', async ({ page }) => {
    await page.goto('/#components')
    const header = page.locator('[data-test="qds-card-header-action"] .ods-card__header')
    const action = header.locator('.q-btn--round')

    for (const mode of ['light', 'dark'] as const) {
      for (const variant of ['win', 'ink', 'one', 'term'] as const) {
        await applyTheme(page, mode, variant)
        const [headerBox, actionBox, paddingEnd] = await Promise.all([
          header.boundingBox(),
          action.boundingBox(),
          header.evaluate((element) => getComputedStyle(element).paddingInlineEnd),
        ])

        expect(headerBox, `${mode}/${variant} card header fixture is rendered`).not.toBeNull()
        expect(actionBox, `${mode}/${variant} round action fixture is rendered`).not.toBeNull()
        expect(headerBox!.x + headerBox!.width - (actionBox!.x + actionBox!.width), `${mode}/${variant} round action stays inset from the header edge`).toBeGreaterThanOrEqual(parseFloat(paddingEnd) - 0.1)
      }
    }
  })

  test('legacy aliases normalize to canonical state, classes, and switcher entries', async ({ page }) => {
    await page.goto('/')
    const aliases = [
      ['studio', 'win'], ['air', 'win'], ['feather', 'ink'], ['mobile', 'one'], ['terminal', 'term'],
    ] as const
    for (const [input, canonical] of aliases) {
      const state = await page.evaluate(({ input, canonical }) => {
        const ds = (window as unknown as { __odsGallery: { setVariant: (value: string) => string; variant: { value: string } } }).__odsGallery
        const returned = ds.setVariant(input)
        return {
          returned,
          value: ds.variant.value,
          canonicalClass: document.body.classList.contains(`ods-variant-${canonical}`),
          oldClass: document.body.classList.contains(`ods-variant-${input}`),
          dataVariant: document.body.dataset.odsVariant,
        }
      }, { input, canonical })
      await page.locator('[data-test="qds-variant-switcher"]').click()
      const menu = page.getByRole('menu', { name: 'Variant', exact: true })
      await expect(menu.locator(`[data-test="qds-variant-option-${canonical}"]`)).toHaveAttribute('aria-checked', 'true')
      const labels = await menu.locator('[role="menuitemradio"] .q-item__label:not(.q-item__label--caption)').allTextContents()
      await page.keyboard.press('Escape')
      await expect(page.locator('#gallery-variant-menu')).toHaveCount(0)
      expect.soft(state.returned, `${input} returns canonical value`).toBe(canonical)
      expect.soft(state.value, `${input} stores canonical value`).toBe(canonical)
      expect.soft(state.canonicalClass, `${input} writes canonical class`).toBe(true)
      expect.soft(state.oldClass, `${input} old class is absent`).toBe(false)
      expect.soft(state.dataVariant, `${input} writes the canonical data-ods-variant`).toBe(canonical)
      expect.soft(labels.map((label) => label.trim()), `${input} exposes only canonical switcher entries`).toEqual(['Osmova', 'Win', 'Ink', 'One', 'Term', 'Shadcn', 'Zen', 'Glass'])
    }
  })

  test('ink paper stays matte with one control hairline, drawn menus and touch rows', async ({ page }) => {
    for (const mode of ['light', 'dark'] as const) {
      await page.goto('/#catalog')
      await applyTheme(page, mode, 'ink')
      expect.soft(await resolvedShadow(page, '--ods-elevation-card'), `${mode}/ink card elevation is matte`).toBe('none')
      await page.locator('[data-test="qds-catalog-color"]').scrollIntoViewIfNeeded()
      expect.soft(await computed(page, '[data-test="qds-catalog-color"]', 'box-shadow'), `${mode}/ink QColor sits on a hard, unblurred shade`).toMatch(INK_SHADE)
      expect.soft(await resolvedColor(page, '--ods-control-stroke-top'), `${mode}/ink control edge is one hairline`).toBe(await resolvedColor(page, '--ods-control-stroke-bottom'))
      const rowHeight = await page.locator('body').evaluate((body) => {
        const probe = document.createElement('div')
        probe.className = 'q-item'
        body.append(probe)
        const height = getComputedStyle(probe).minHeight
        probe.remove()
        return height
      })
      expect.soft(rowHeight, `${mode}/ink list rows follow the pointer`).toBe((await coarsePointer(page)) ? '44px' : '40px')

      await page.goto('/#components')
      const trigger = page.getByRole('button', { name: 'Open menu', exact: true })
      await trigger.scrollIntoViewIfNeeded()
      await trigger.click()
      const menu = page.locator('.q-menu').first()
      await expect(menu).toBeVisible()
      expect.soft(await menu.evaluate((el) => getComputedStyle(el).borderImageSource), `${mode}/ink menu is framed by the pen`).toMatch(/^url\("data:image\/svg/)
      await page.keyboard.press('Escape')
    }
  })

  test('term stays crisp and opaque with ruled amber keys, readable text and touch rows', async ({ page }) => {
    const ratio = async (first: string, second: string) => contrast(parseColor(await resolvedColor(page, first)), parseColor(await resolvedColor(page, second)))
    for (const mode of ['light', 'dark'] as const) {
      await page.goto('/#catalog')
      await applyTheme(page, mode, 'term')
      expect.soft(await resolvedShadow(page, '--ods-elevation-card'), `${mode}/term cards are flat`).toBe('none')
      expect.soft(await resolvedShadow(page, '--ods-shadow-8'), `${mode}/term has no glow or drop shadow`).toBe('none')
      expect.soft(await resolvedColor(page, '--ods-control-stroke-top'), `${mode}/term control edge is one hairline`).toBe(await resolvedColor(page, '--ods-control-stroke-bottom'))
      expect.soft(await resolvedColor(page, '--ods-control-stroke-default'), `${mode}/term control stroke is the border hairline`).toBe(await resolvedColor(page, '--ods-border'))
      expect.soft(await computed(page, '.q-card', 'background-image'), `${mode}/term card has no amber wash`).toBe('none')
      expect.soft(await computed(page, '.q-card', 'background-color'), `${mode}/term card is an opaque pane`).toBe(await resolvedColor(page, '--ods-surface-0'))
      for (const surface of ['--ods-surface-0', '--ods-surface-1', '--ods-surface-2']) {
        expect.soft(await ratio('--ods-text-muted', surface), `${mode}/term muted text on ${surface}`).toBeGreaterThanOrEqual(4.5)
        expect.soft(await ratio('--ods-border', surface), `${mode}/term control stroke on ${surface}`).toBeGreaterThanOrEqual(3)
      }
      for (const surface of ['--ods-surface-0', '--ods-surface-1']) {
        expect.soft(await ratio('--ods-stroke-focus', surface), `${mode}/term focus ring on ${surface}`).toBeGreaterThanOrEqual(3)
        expect.soft(await ratio('--ods-fg-brand', surface), `${mode}/term brand text on ${surface}`).toBeGreaterThanOrEqual(4.5)
      }

      const toggle = '[data-test="qds-btn-toggle"]'
      expect.soft(await renderedContrast(page, `${toggle} .q-btn[aria-pressed="false"]`, toggle), `${mode}/term inactive segment text`).toBeGreaterThanOrEqual(4.5)
      const checkbox = '[data-test="qds-catalog-checkbox"] .q-checkbox__bg'
      expect.soft(await computed(page, checkbox, 'border-top-color'), `${mode}/term checked box is ruled in its on-fill ink`).toBe(await resolvedColor(page, '--ods-text-on-primary'))
      if (mode === 'light') expect.soft(await renderedBoundaryContrast(page, checkbox, '.q-card'), 'light/term checked box boundary on cream').toBeGreaterThanOrEqual(3)

      const rowHeight = await page.locator('body').evaluate((body) => {
        const probe = document.createElement('div')
        probe.className = 'q-item'
        body.append(probe)
        const height = getComputedStyle(probe).minHeight
        probe.remove()
        return height
      })
      expect.soft(rowHeight, `${mode}/term list rows follow the pointer`).toBe((await coarsePointer(page)) ? '44px' : '38px')

      await page.goto('/#components')
      const trigger = page.getByRole('button', { name: 'Open menu', exact: true })
      await trigger.scrollIntoViewIfNeeded()
      await trigger.click()
      const menu = page.locator('.q-menu').first()
      await expect(menu).toBeVisible()
      expect.soft(await menu.evaluate((el) => getComputedStyle(el).backdropFilter), `${mode}/term menu keeps its acrylic`).toContain('blur')
      expect.soft(await menu.evaluate((el) => getComputedStyle(el).borderTopColor), `${mode}/term menu takes the crisp hairline`).toBe(await resolvedColor(page, '--ods-border'))
      await page.keyboard.press('Escape')

      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
      await page.goto('/#components')
      await applyTheme(page, mode, 'term')
      await trigger.scrollIntoViewIfNeeded()
      await trigger.click()
      await expect(menu).toBeVisible()
      expect.soft(await menu.evaluate((el) => getComputedStyle(el).backdropFilter), `${mode}/term menu turns solid under reduced transparency`).toBe('none')
      expect.soft(await menu.evaluate((el) => getComputedStyle(el).backgroundColor), `${mode}/term solid menu is the pane surface`).toBe(await resolvedColor(page, '--ods-surface-0'))
      await page.keyboard.press('Escape')
      await cdp.send('Emulation.setEmulatedMedia', { features: [] })

      await page.goto('/#forms')
      await applyTheme(page, mode, 'term')
      for (const state of ['positive', 'warning', 'error']) {
        const stroke = parseColor(await computed(page, `[data-test="qds-forms-state-${state}"] .q-field__control`, 'border-top-color', '::before'))
        for (const surface of ['--ods-surface-0', '--ods-surface-1', '--ods-surface-2']) {
          expect.soft(contrast(stroke, parseColor(await resolvedColor(page, surface))), `${mode}/term ${state} field stroke on ${surface}`).toBeGreaterThanOrEqual(3)
        }
      }

      await page.goto('/#scenes')
      const eyebrow = '[data-test="qds-scene-term"] .scene-panel__eyebrow'
      await page.locator(eyebrow).scrollIntoViewIfNeeded()
      expect.soft(await renderedContrast(page, eyebrow, '[data-test="qds-scene-card-term"]'), `${mode}/term scene eyebrow is never amber text on cream`).toBeGreaterThanOrEqual(4.5)

      await applyTheme(page, mode, 'one')
      const frameCard = parseColor(await computed(page, '[data-test="qds-scene-card-term"]', 'background-color'))
      expect.soft(frameCard[3], `${mode}/term scene card stays an opaque pane on a One page`).toBe(1)
      expect.soft(await renderedContrast(page, '[data-test="qds-scene-card-term"] .scene-panel__copy', '[data-test="qds-scene-card-term"]'), `${mode}/term scene copy is readable on a One page`).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('one stays neutral with toned blocks, a calm blue accent, readable text and touch rows', async ({ page }, info) => {
    const ratio = async (first: string, second: string) => contrast(parseColor(await resolvedColor(page, first)), parseColor(await resolvedColor(page, second)))
    for (const mode of ['light', 'dark'] as const) {
      await page.goto('/#catalog')
      await applyTheme(page, mode, 'one')
      expect.soft(await customProperty(page, '--ods-surface-1'), `${mode}/one page is neutral grey or true black`).toBe(mode === 'light' ? '#f2f2f2' : '#000000')
      expect.soft(await computed(page, 'body', 'background-image', '::before'), `${mode}/one page has no tinted backdrop`).toBe('none')
      for (const token of ['--ods-surface-0', '--ods-surface-focus-block', '--ods-surface-transient']) {
        const [red, green, blue] = parseColor(await resolvedColor(page, token))
        expect.soft(Math.max(red, green, blue) - Math.min(red, green, blue), `${mode}/one ${token} has no lavender cast`).toBe(0)
      }
      const [red, green, blue] = parseColor(await resolvedColor(page, '--ods-color-primary'))
      expect.soft(blue > green && green > red, `${mode}/one primary is a calm blue, not purple`).toBe(true)
      expect.soft(await computed(page, '.q-card', 'background-image'), `${mode}/one card has no tonal wash`).toBe('none')
      expect.soft(await computed(page, '.q-card', 'background-color'), `${mode}/one card is an opaque block`).toBe(await resolvedColor(page, '--ods-surface-0'))
      for (const surface of ['--ods-surface-0', '--ods-surface-1', '--ods-surface-2', '--ods-surface-focus-block', '--ods-surface-brand-soft']) {
        expect.soft(await ratio('--ods-text-muted', surface), `${mode}/one muted text on ${surface}`).toBeGreaterThanOrEqual(4.5)
        expect.soft(await ratio('--ods-fg-brand', surface), `${mode}/one brand text on ${surface}`).toBeGreaterThanOrEqual(4.5)
      }
      expect.soft(await ratio('--ods-text-muted', '--ods-control-fill-hover'), `${mode}/one placeholder on a hovered field`).toBeGreaterThanOrEqual(4.5)
      for (const surface of ['--ods-surface-0', '--ods-surface-1']) {
        expect.soft(await ratio('--ods-stroke-focus', surface), `${mode}/one focus ring on ${surface}`).toBeGreaterThanOrEqual(3)
      }
      expect.soft(await computed(page, '[data-test="qds-btn-toggle"] .q-btn', 'border-top-left-radius'), `${mode}/one segments are pills`).toBe('9999px')
      const toggle = '[data-test="qds-btn-toggle"]'
      expect.soft(await renderedContrast(page, `${toggle} .q-btn[aria-pressed="false"]`, toggle), `${mode}/one inactive segment text`).toBeGreaterThanOrEqual(4.5)

      const rowHeight = await page.locator('body').evaluate((body) => {
        const probe = document.createElement('div')
        probe.className = 'q-item'
        body.append(probe)
        const height = getComputedStyle(probe).minHeight
        probe.remove()
        return height
      })
      expect.soft(rowHeight, `${mode}/one list rows follow the pointer`).toBe((await coarsePointer(page)) ? '56px' : '48px')

      await page.goto('/#forms')
      await applyTheme(page, mode, 'one')
      for (const state of ['positive', 'warning', 'error']) {
        const stroke = parseColor(await computed(page, `[data-test="qds-forms-state-${state}"] .q-field__control`, 'border-top-color', '::before'))
        for (const surface of ['--ods-surface-0', '--ods-surface-focus-block']) {
          expect.soft(contrast(stroke, parseColor(await resolvedColor(page, surface))), `${mode}/one ${state} field stroke on ${surface}`).toBeGreaterThanOrEqual(3)
        }
      }

      const restStroke = parseColor(await computed(page, '[data-test="qds-forms-state-rest"] .q-field__control', 'border-top-color', '::before'))
      for (const surface of ['--ods-surface-0', '--ods-surface-focus-block']) {
        expect.soft(contrast(restStroke, parseColor(await resolvedColor(page, surface))), `${mode}/one rest field boundary on ${surface}`).toBeGreaterThanOrEqual(3)
      }
      await page.locator('[data-test="qds-forms-focus-trigger"]').click()
      const focused = '[data-test="qds-forms-state-focus"] .q-field__control'
      await expect(page.locator('[data-test="qds-forms-state-focus"] .q-field')).toHaveClass(/q-field--highlighted/)
      expect.soft(await computed(page, focused, 'border-top-width', '::before'), `${mode}/one focus draws a 2px perimeter`).toBe('2px')
      const focusStroke = await resolvedColor(page, '--ods-stroke-focus')
      await expect.soft.poll(async () => computed(page, focused, 'border-top-color', '::before'), `${mode}/one focus perimeter is the brand stroke`).toBe(focusStroke)
      expect.soft(await computed(page, focused, 'transform', '::after'), `${mode}/one focus has no underline bar`).toBe('matrix(0, 0, 0, 1, 0, 0)')

      await page.goto('/#components')
      await applyTheme(page, mode, 'one')
      await page.locator('[data-test="qds-dialog-prompt-trigger"]').click()
      const dialog = page.locator('[data-test="qds-dialog-prompt"]')
      await expect(dialog).toBeVisible()
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
      await expect(dialog.locator('.q-field').first()).not.toHaveClass(/q-field--focused/)
      const dialogFill = parseColor(await dialog.evaluate((el) => getComputedStyle(el).backgroundColor))
      await expect.soft.poll(async () => contrast(parseColor(await dialog.locator('.q-field__control').first().evaluate((el) => getComputedStyle(el).backgroundColor)), dialogFill), `${mode}/one field in a dialog is a visible step from the dialog fill`).toBeGreaterThanOrEqual(1.15)
      await page.keyboard.press('Escape')

      await page.goto('/#catalog')
      await applyTheme(page, mode, 'one')
      const date = page.locator('[data-test="qds-catalog-date"]')
      await date.scrollIntoViewIfNeeded()
      const fit = await date.evaluate((el) => {
        const root = el.matches('.q-date') ? el : (el.querySelector('.q-date') as HTMLElement)
        const overflow = (selector: string) => {
          const node = root.querySelector(selector) as HTMLElement
          return node.scrollWidth - node.clientWidth
        }
        return { days: overflow('.q-date__calendar-days'), navigation: overflow('.q-date__navigation'), content: (root.querySelector('.q-date__content') as HTMLElement).getBoundingClientRect().width - root.getBoundingClientRect().width }
      })
      expect.soft(fit.days, `${mode}/one calendar days fit their container`).toBeLessThanOrEqual(0)
      expect.soft(fit.navigation, `${mode}/one calendar navigation fits`).toBeLessThanOrEqual(0)
      expect.soft(fit.content, `${mode}/one calendar content fits the picker`).toBeLessThanOrEqual(0)

      await page.goto('/#apps')
      const navCard = page.locator('[data-test="qds-apps-nav-card"]')
      const settledBox = async () => {
        await waitForThemePaint(page)
        await expect.poll(async () => (await navCard.boundingBox())?.x ?? -1).toBeGreaterThanOrEqual(0)
        await navCard.evaluate(async element => {
          let previous = '', stable = 0
          for (let frame = 0; frame < 180; frame++) {
            await new Promise(requestAnimationFrame)
            const rect = element.getBoundingClientRect()
            const key = [rect.x, rect.y, rect.width, rect.height].join(',')
            let entering = false
            for (let node: Element | null = element; node; node = node.parentElement) {
              if ([...node.classList].some(name => /(?:enter|leave)-(?:active|from|to)$/.test(name))) entering = true
            }
            stable = !entering && document.fonts.status === 'loaded' && key === previous ? stable + 1 : 0
            previous = key
            if (stable >= 3) return
          }
          throw new Error('Navigation card did not reach stable native panel/font geometry')
        })
        return (await navCard.boundingBox())!
      }
      await applyTheme(page, mode, 'win')
      const fluentCard = await settledBox()
      await applyTheme(page, mode, 'one')
      const oneCard = await settledBox()
      expect.soft(Math.abs(oneCard.x - fluentCard.x), `${mode}/one page gutter stays within One's wider space step of Fluent`).toBeLessThanOrEqual(4)
      expect.soft(Math.abs(oneCard.width - fluentCard.width), `${mode}/one cards keep the Fluent width within the gutter step`).toBeLessThanOrEqual(8)
      const active = '[data-test="qds-apps-nav-drawer"] .q-item--active'
      await waitForThemePaint(page)
      const endpoint = await page.locator(active).evaluate(element => {
        const style = getComputedStyle(element)
        return { foreground: style.color, background: style.backgroundColor, block: getComputedStyle(element.closest('.q-list')!).backgroundColor, fonts: document.fonts.status }
      })
      const block = parseColor(endpoint.block)
      const activeFill = parseColor(endpoint.background)
      expect.soft(activeFill.slice(0, 3), `${mode}/one active nav item stands out from its block`).not.toEqual(block.slice(0, 3))
      const endpointContrast = contrast(parseColor(endpoint.foreground), activeFill)
      expect.soft(endpointContrast, `${mode}/one active nav label contrast`).toBeGreaterThanOrEqual(4.5)
      await info.attach(`one-${mode}-settled-native-endpoint`, { body: JSON.stringify({ mode, fluentCard, oneCard, gutterDelta: Math.abs(oneCard.x - fluentCard.x), widthDelta: Math.abs(oneCard.width - fluentCard.width), ...endpoint, contrast: endpointContrast }), contentType: 'application/json' })
      expect.soft(await computed(page, '[data-test="qds-apps-subpage-panels"] .ods-settings-card', 'background-color'), `${mode}/one nested settings card takes the nested block tone`).toBe(await resolvedColor(page, '--ods-surface-focus-block'))

      await page.goto('/#scenes')
      await applyTheme(page, mode, 'term')
      const frameCard = '[data-test="qds-scene-card-one"]'
      await page.locator(frameCard).scrollIntoViewIfNeeded()
      expect.soft(parseColor(await computed(page, frameCard, 'background-color'))[3], `${mode}/one scene card stays an opaque block on a Term page`).toBe(1)
      expect.soft(await renderedContrast(page, `${frameCard} .scene-panel__copy`, frameCard), `${mode}/one scene copy is readable on a Term page`).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('quasar utilities, prose links, grey chips and custom focus survive every variant', async ({ page }) => {
    const height = (selector: string) => page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().height)
    const ring = (selector: string) => page.locator(selector).first().evaluate((el) => {
      (el as HTMLElement).focus()
      const s = getComputedStyle(el)
      return { visible: el.matches(':focus-visible'), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset, ink: s.color }
    })
    for (const mode of ['light', 'dark'] as const) {
      for (const variant of CANONICAL_VARIANTS) {
        const cell = `${mode}/${variant}`
        await page.goto('/#components')
        await applyTheme(page, mode, variant)
        expect.soft(await computed(page, '[data-test="qds-btn-variant-case"]', 'text-transform'), `${cell} button takes the variant case`).toBe(variant === 'term' ? 'uppercase' : 'none')
        expect.soft(await computed(page, '[data-test="qds-btn-no-caps"]', 'text-transform'), `${cell} no-caps keeps the authored case`).toBe('none')
        const row = '[data-test="qds-dense-row"]'
        const field = await height(`${row} .q-field__control`)
        for (const button of await page.locator(`${row} .q-btn`).all()) {
          expect.soft(await button.evaluate((el) => el.getBoundingClientRect().height), `${cell} dense button matches the dense field`).toBe(field)
        }
        if (variant === 'term') expect.soft(field, `${cell} dense controls inherit the base sm size`).toBe((await coarsePointer(page)) ? 40 : 32)
        const chip = '[data-test="qds-chip-grey"]'
        expect.soft(await renderedContrast(page, chip, '.q-card'), `${cell} grey chip text contrasts with its fill`).toBeGreaterThanOrEqual(4.5)
        if (variant === 'ink') {
          const wash = await page.locator(chip).evaluate((el) => getComputedStyle(el, '::before').backgroundColor)
          expect.soft(wash, `${cell} grey chip is a dab of wash`).toBe(await resolvedColor(page, '--_ods-ink-wash'))
        }
        else expect.soft(await computed(page, chip, 'background-color'), `${cell} grey chip is the neutral layer`).toBe(await resolvedColor(page, '--ods-bg-layer'))

        await page.goto('/#typography')
        await applyTheme(page, mode, variant)
        expect.soft(await computed(page, '[data-test="qds-type-subtitle-bold"]', 'font-weight'), `${cell} text-weight-bold beats the type scale`).toBe('700')
        expect.soft(await computed(page, '[data-test="qds-type-subtitle"]', 'font-weight'), `${cell} subtitle keeps its scale weight`).toBe(await customProperty(page, '--ods-font-weight-subtitle1'))
        expect.soft(await computed(page, '[data-test="qds-type-overline-capitalize"]', 'text-transform'), `${cell} text-capitalize beats the overline case`).toBe('capitalize')
        const link = '[data-test="qds-type-link"]'
        expect.soft(await computed(page, link, 'color'), `${cell} prose link takes the brand ink`).toBe(await resolvedColor(page, '--ods-fg-brand'))
        expect.soft(await computed(page, link, 'text-decoration-line'), `${cell} prose link keeps an underline`).toBe('underline')
        expect.soft(contrast(parseColor(await computed(page, link, 'color')), parseColor(await resolvedColor(page, '--ods-surface-0'))), `${cell} prose link contrast`).toBeGreaterThanOrEqual(4.5)
        for (const anchor of await page.locator('[data-test="qds-type-anchors"] a').all()) {
          expect.soft(await anchor.evaluate((el) => getComputedStyle(el).textDecorationLine), `${cell} Quasar anchor components keep no underline`).toBe('none')
          // Ink has a single ink, so the brand foreground and an anchor's own colour coincide there.
          if (variant !== 'ink') expect.soft(await anchor.evaluate((el) => getComputedStyle(el).color), `${cell} Quasar anchor components keep their own ink`).not.toBe(await resolvedColor(page, '--ods-fg-brand'))
        }
        const focusStroke = await resolvedColor(page, variant === 'win' ? '--_ods-win-focus-outer' : '--ods-stroke-focus')
        for (const target of [link, '[data-test="qds-type-role-button"]']) {
          const focus = await ring(target)
          expect.soft(focus.visible, `${cell} ${target} shows focus-visible`).toBe(true)
          expect.soft([focus.style, focus.width, focus.color], `${cell} ${target} takes the ODS ring`).toEqual(['solid', '2px', focusStroke])
          const offset = Number.parseFloat(focus.offset)
          if (target === link) expect.soft(offset, `${cell} prose link ring sits outside the text`).toBeGreaterThan(0)
          else expect.soft(offset, `${cell} custom control ring is inset so full-width rows keep all four sides`).toBeLessThan(0)
        }

        await page.goto('/#apps')
        await applyTheme(page, mode, variant)
        for (const segment of ['.q-btn-dropdown--current', '.q-btn-dropdown__arrow-container']) {
          const focus = await ring(`[data-test="qds-apps-split"] ${segment}`)
          expect.soft(Number.parseFloat(focus.offset), `${cell} joined ${segment} rings inside its edge`).toBeLessThan(0)
          expect.soft(focus.color, `${cell} joined ${segment} ring takes the on-fill ink`).toBe(focus.ink)
        }
      }
    }
  })

  test('system mode follows emulated light and dark preference', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const setSystem = () => page.evaluate(() => {
      const ds = (window as unknown as { __odsGallery: { setMode: (value: 'system') => string; resolvedMode: { value: string } } }).__odsGallery
      return { returned: ds.setMode('system'), resolved: ds.resolvedMode.value, body: document.body.dataset.odsResolved }
    })
    expect(await setSystem()).toMatchObject({ returned: 'system', resolved: 'light', body: 'light' })
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect.poll(setSystem).toMatchObject({ returned: 'system', resolved: 'dark', body: 'dark' })
  })
})
