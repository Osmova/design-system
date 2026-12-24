# Component sources

The components and `src/index.css` were written by the official command-line tools and are not edited, except as listed below.

| Folder | Tool | Style |
| --- | --- | --- |
| `src/react/components/ui` | `shadcn@4.24.1 add` | `radix-nova` |
| `src/vue/components/ui` | `shadcn-vue@2.9.0 add` | `reka-nova` |
| `src/svelte/components/ui`, `src/svelte/lib/utils.ts` | `shadcn-svelte@1.8.2 add` | `nova` |

Components: `button input card select dialog tabs checkbox switch badge table`, plus `separator`, which the Svelte `select`
needs. They were generated with the import aliases `@/react`, `@/vue` and `@/svelte`, so that the three sets can live in one app.

`src/index.css` is the file `shadcn init` and `shadcn eject` produce, with two changes: the two `@osmova/design-system`
imports were added, and the import of the Geist font files was removed.

## License

MIT License

Copyright (c) 2023 shadcn (shadcn/ui)
Copyright (c) 2023 unovue (shadcn-vue)
Copyright (c) 2023 Hunter Johnston <https://github.com/huntabyte> (shadcn-svelte)
Copyright (c) 2023 CokaKoala <https://github.com/adriangonz97> (shadcn-svelte)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
