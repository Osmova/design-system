import { VARIANTS, createDesignController } from '@osmova/design-system'

const theme = createDesignController({ mode: 'light', variant: 'default', persist: false })
theme.start()

for (const [id, key, values] of [['variant', 'variant', VARIANTS], ['scheme', 'mode', ['light', 'dark']]]) {
  const select = document.getElementById(id)
  select.append(...values.map((value) => new Option(value, value, false, theme.get()[key] === value)))
  select.addEventListener('change', () => theme.set({ [key]: select.value }))
}
