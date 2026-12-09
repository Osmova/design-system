import { writeFileSync } from 'node:fs'
import { themeBootstrapSource } from '../dist/bootstrap/index.js'

// Classic head script for strict CSP: same resolver as the controller, options read from `data-ods-*` on <html>.
writeFileSync(new URL('../dist/bootstrap.js', import.meta.url), `${themeBootstrapSource(null)}\n`)
