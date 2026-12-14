import { realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// A missing or unresolvable argv[1] (stdin, -e) means imported, not run.
export const isMain = (url) => { try { return url === pathToFileURL(realpathSync(process.argv[1])).href } catch { return false } }
