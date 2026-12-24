import type presetWind4 from '@unocss/preset-wind4'
import { ODS_UNO_FONTS, ODS_UNO_THEME, ODS_UNO_VARIANTS } from './theme.js'

type OdsPreset = ReturnType<typeof presetWind4>

// presetWind4 reads no named spacing in these utilities.
const UNNAMED_SPACING = /^(-?(?:inset|inset-(?:[xyse]|bs|be)|top|right|bottom|left|start|end|basis|translate|translate-[xyz]|indent|leading)-)(ods-[\w-]+)$/

const scoped = (prefix: string, scope: string) => (matcher: string) => matcher.startsWith(prefix)
  ? { matcher: matcher.slice(prefix.length), selector: (s: string) => s + scope }
  : undefined

/** The utilities and variants of `./tailwind` and `./tailwind/dark` for UnoCSS, next to `presetWind4()`. */
export function presetOds(): OdsPreset {
  return {
    name: '@osmova/design-system',
    enforce: 'pre', // presetWind4 has its own `dark:`, on `.dark`; the first match wins.
    theme: structuredClone(ODS_UNO_THEME),
    extendTheme: (theme) => {
      const { font, default: { font: body, monoFont } } = ODS_UNO_FONTS
      theme.font = { ...theme.font, ...font }
      theme.default = { ...theme.default, font: { ...theme.default?.font, ...body }, monoFont: { ...theme.default?.monoFont, ...monoFont } }
    },
    variants: [
      ...Object.entries(ODS_UNO_VARIANTS).flatMap(([name, scope]) => [
        // `:is` has weight: UnoCSS orders utilities by rule, so at the weight of `hidden`, `dark:block` could lose.
        { name, match: scoped(`${name}:`, `:is(${scope}, ${scope} *)`) },
        { name: `not-${name}`, match: scoped(`not-${name}:`, `:not(${scope}, ${scope} *)`) },
      ]),
      {
        name: 'ods-spacing',
        match: (matcher: string) => {
          const [, utility, key] = matcher.match(UNNAMED_SPACING) ?? []
          const value = (ODS_UNO_THEME.spacing as Record<string, string>)[key]
          return value && { matcher: `${utility}[${value}]` }
        },
      },
    ],
    // presetWind4 pairs each text size with a line height; ODS sizes have none.
    postprocess: (util) => {
      util.entries = util.entries.filter(([prop, value]) => prop !== 'line-height' || !/--text-ods-[\w-]+-lineHeight/.test(String(value)))
    },
  }
}
