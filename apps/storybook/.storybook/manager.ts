import { addons } from 'storybook/manager-api'
import { create } from 'storybook/theming'

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Osmova Design System',
    brandUrl: 'https://qds.osmova.com',
    brandTarget: '_self',
  }),
})
