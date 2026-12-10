import vm from 'node:vm'
import { themeBootstrapSource } from '@osmova/design-system'

export function element(attributes = {}, classes = [], colorScheme = '') {
  const attrs = new Map(Object.entries(attributes))
  const classSet = new Set(classes)
  const style = {
    colorScheme,
    removeProperty(name) {
      if (name === 'color-scheme') this.colorScheme = ''
    },
  }
  return {
    attrs, classes: classSet, style,
    setAttribute: (name, value) => attrs.set(name, String(value)),
    removeAttribute: (name) => attrs.delete(name),
    getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
    classList: {
      contains: (name) => classSet.has(name),
      toggle: (name, force) => (force ? classSet.add(name) : classSet.delete(name)),
      remove: (...names) => names.forEach((name) => classSet.delete(name)),
    },
  }
}

export function environment({ storage = {}, prefersDark = false, throwing = false, throwingGetter = false, html = element() } = {}) {
  const map = new Map(Object.entries(storage).map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]))
  const listeners = new Set()
  const media = {
    matches: prefersDark,
    addEventListener: (_type, fn) => listeners.add(fn),
    removeEventListener: (_type, fn) => listeners.delete(fn),
  }
  const localStorage = {
    getItem(key) {
      if (throwing) throw new Error('denied')
      return map.has(key) ? map.get(key) : null
    },
    setItem(key, value) {
      if (throwing) throw new Error('denied')
      map.set(key, String(value))
    },
    removeItem: (key) => map.delete(key),
  }
  const win = { matchMedia: () => media }
  Object.defineProperty(win, 'localStorage', {
    configurable: true,
    get() {
      if (throwingGetter) throw new Error('SecurityError')
      return localStorage
    },
  })
  return {
    win, doc: { documentElement: html }, html, map, listeners,
    change(matches) {
      media.matches = matches
      listeners.forEach((fn) => fn({ matches }))
    },
  }
}

const originals = ['window', 'document'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)])

export function install(env) {
  globalThis.window = env.win
  globalThis.document = env.doc
}

export function uninstall() {
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete globalThis[name]
  }
}

// Runs the serialized bootstrap in a fresh realm: it sees only `window` and `document`, never this module scope.
export function runBootstrap(env, options = {}) {
  vm.runInNewContext(themeBootstrapSource(options), { window: env.win, document: env.doc })
}

const MARKERS = ['data-ods-variant', 'data-ods-scheme', 'data-ods-shadcn-base-color', 'data-ods-shadcn-accent', 'data-ods-ink']

export function markers(el, { withBoot = false } = {}) {
  const names = withBoot ? [...MARKERS, 'data-ods-boot'] : MARKERS
  const attrs = Object.fromEntries([...el.attrs].filter(([name]) => names.includes(name)).sort())
  return { attrs, classes: [...el.classes].sort(), colorScheme: el.style.colorScheme }
}

export function attributeOptions(options) {
  const names = {
    mode: 'data-ods-default-mode', variant: 'data-ods-default-variant', shadcnBaseColor: 'data-ods-default-shadcn-base-color',
    shadcnAccent: 'data-ods-default-shadcn-accent', inkColor: 'data-ods-default-ink-color', storageKey: 'data-ods-storage-key',
    darkClass: 'data-ods-dark-class', persist: 'data-ods-persist', syncWithSystem: 'data-ods-sync-with-system',
  }
  return Object.fromEntries(Object.entries(options).map(([key, value]) => [names[key], String(value)]))
}
