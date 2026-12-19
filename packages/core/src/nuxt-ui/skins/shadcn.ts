import type { NuxtUiSkin } from '../index.js'

// shadcn variant skin (lane NX-shadcn). Same contract as `default.ts`: unprefixed classes read
// `--_ods-nx-<component>-<property>`, which `shadcn.css` sets under [data-ods-variant=shadcn].

export const shadcnSkin: NuxtUiSkin = {
  variant: 'shadcn',
  ui: {},
}

export default shadcnSkin
