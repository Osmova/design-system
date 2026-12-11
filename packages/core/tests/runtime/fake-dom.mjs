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

// DOM-shaped element: `class` and `style` are real attributes kept in sync with classList and the CSSOM, as in a browser.
export function domElement(attributes = {}) {
  const attrs = new Map(Object.entries(attributes))
  const decls = new Map()
  const parse = (text) => {
    decls.clear()
    for (const part of (text ?? '').split(';')) {
      const match = /^\s*([\w-]+)\s*:\s*(.*?)\s*(!important)?\s*$/.exec(part)
      if (match) decls.set(match[1], { value: match[2], priority: match[3] ? 'important' : '' })
    }
  }
  const sync = () => attrs.set('style', [...decls].map(([n, d]) => `${n}: ${d.value}${d.priority ? ' !important' : ''};`).join(' '))
  const tokens = () => (attrs.get('class') ?? '').split(/\s+/).filter(Boolean)
  parse(attrs.get('style'))
  return {
    attrs,
    setAttribute(name, value) { attrs.set(name, String(value)); if (name === 'style') parse(String(value)) },
    removeAttribute(name) { attrs.delete(name); if (name === 'style') decls.clear() },
    getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
    classList: {
      contains: (name) => tokens().includes(name),
      toggle(name, force) {
        const list = tokens()
        const on = force ?? !list.includes(name)
        if (on && !list.includes(name)) attrs.set('class', [...list, name].join(' '))
        if (!on && attrs.has('class')) attrs.set('class', list.filter((t) => t !== name).join(' '))
        return on
      },
      remove(...names) {
        if (attrs.has('class')) attrs.set('class', tokens().filter((t) => !names.includes(t)).join(' '))
      },
    },
    style: {
      getPropertyValue: (name) => decls.get(name)?.value ?? '',
      getPropertyPriority: (name) => decls.get(name)?.priority ?? '',
      setProperty(name, value, priority = '') { decls.set(name, { value, priority }); sync() },
      removeProperty(name) { if (decls.delete(name)) sync() },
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
