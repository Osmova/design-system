import { VARIANTS, createDesignController } from '@osmova/design-system'

// `darkClass` keeps the `.dark` variant of a stock globals.css on the ODS scheme.
const theme = createDesignController({ mode: 'light', variant: 'default', darkClass: 'dark', persist: false })
theme.start()

for (const [id, key, values] of [['variant', 'variant', VARIANTS], ['scheme', 'mode', ['light', 'dark']]]) {
  const select = document.getElementById(id)
  select.append(...values.map((value) => new Option(value, value, false, theme.get()[key] === value)))
  select.addEventListener('change', () => theme.set({ [key]: select.value }))
}
