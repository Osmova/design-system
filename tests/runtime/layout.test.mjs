import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { Quasar, QDrawer, QFooter, QHeader, QLayout, QPage } from 'quasar'
import { QdsDrawer, QdsFooter, QdsHeader } from '@osmova/quasar-design-system/layout'
import { DESIGN_SYSTEM_THEME_KEY } from '@osmova/quasar-design-system/runtime'

const userAgent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

async function render(drawer, header, footer, variant) {
  const ssrContext = { req: { headers: { 'user-agent': userAgent } } }
  const app = createSSRApp({
    render: () => h(QLayout, {}, {
      default: () => [
        header === null ? null : h(QdsHeader, header ?? {}, { default: () => 'head' }),
        drawer === null ? null : h(QdsDrawer, drawer, { default: () => 'nav', mini: () => 'mini-nav' }),
        footer === null ? null : h(QdsFooter, footer ?? {}, { default: () => 'foot' }),
        h(QPage, {}, { default: () => 'page' }),
      ],
    }),
  })
  app.use(Quasar, {}, ssrContext)
  if (variant) app.provide(DESIGN_SYSTEM_THEME_KEY, { variant: { value: variant } })
  return renderToString(app, ssrContext)
}

function section(html, tag) {
  const open = new RegExp(`<${tag}[^>]*class="[^"]*q-(?:header|drawer|footer)[^"]*"[^>]*>`, 'g')
  return [...html.matchAll(open)].map((match) => match[0])
}

function classesOf(html, tag, needle) {
  const found = section(html, tag).find((open) => open.includes(needle))
  assert.ok(found, `expected an element containing ${needle} for <${tag}>`)
  return found.match(/class="([^"]*)"/)[1].split(/\s+/).filter(Boolean)
}

test('floating=true emits qds-floating and floating=false emits qds-floating-off', async () => {
  const html = await render({ floating: true }, { floating: true }, { floating: false })

  assert.ok(classesOf(html, 'header', 'qds-floating').includes('qds-floating'))
  assert.ok(classesOf(html, 'div', 'q-drawer__content').includes('qds-floating'))
  const footer = classesOf(html, 'footer', 'qds-floating-off')
  assert.ok(footer.includes('qds-floating-off'))
  assert.ok(!footer.includes('qds-floating'))
})

test('floating defaults to the variant: no class is emitted', async () => {
  const html = await render({}, {}, {})
  for (const classes of [classesOf(html, 'header', 'q-header'), classesOf(html, 'div', 'q-drawer__content'), classesOf(html, 'footer', 'q-footer')]) {
    assert.ok(!classes.includes('qds-floating'), `unexpected qds-floating in ${classes.join(' ')}`)
    assert.ok(!classes.includes('qds-floating-off'), `unexpected qds-floating-off in ${classes.join(' ')}`)
  }
})

test('the floating prop never reaches the DOM and author attrs are kept', async () => {
  const html = await render(
    { floating: true, mini: true, behavior: 'desktop', class: 'author-drawer' },
    { floating: true, class: 'author-header', 'data-testid': 'head' },
    { floating: false, id: 'author-footer' },
  )

  assert.doesNotMatch(html, /\sfloating(?:=|\s|>)/i)
  const header = classesOf(html, 'header', 'qds-floating')
  assert.ok(header.includes('author-header'))
  assert.match(section(html, 'header').find((open) => open.includes('qds-floating')), /data-testid="head"/)
  assert.ok(classesOf(html, 'div', 'q-drawer__content').includes('author-drawer'))
  assert.match(section(html, 'footer').find((open) => open.includes('q-footer')), /id="author-footer"/)
})

test('floating mini drawer defaults to the 66px rail and the author mini width wins', async () => {
  const [defaulted, authored, off] = await Promise.all([
    render({ floating: true, mini: true, behavior: 'desktop' }, null, null),
    render({ floating: true, mini: true, behavior: 'desktop', 'mini-width': 80 }, null, null),
    render({ mini: true, behavior: 'desktop' }, null, null),
  ])

  assert.match(defaulted, /--q-drawer-width:66px/)
  assert.match(authored, /--q-drawer-width:80px/)
  assert.doesNotMatch(off, /--q-drawer-width:66px/)
  assert.match(off, /--q-drawer-width:57px/)
})

test('props, attrs and slots still reach the native components', async () => {
  const html = await render(
    { floating: true, side: 'right', behavior: 'desktop', width: 260, role: 'complementary', 'aria-label': 'Nav' },
    { floating: true, bordered: true },
    { floating: false, bordered: true },
  )

  assert.ok(classesOf(html, 'div', 'q-drawer__content').includes('q-drawer__content'))
  assert.match(html, /--q-drawer-width:260px/)
  assert.ok(classesOf(html, 'aside', 'q-drawer--right').includes('q-drawer--right'))
  assert.match(section(html, 'aside').find((open) => open.includes('q-drawer')), /role="complementary"/)
  assert.match(section(html, 'aside').find((open) => open.includes('q-drawer')), /aria-label="Nav"/)
  assert.ok(classesOf(html, 'header', 'q-header--bordered').includes('q-header--bordered'))
  assert.ok(classesOf(html, 'footer', 'q-footer--bordered').includes('q-footer--bordered'))
  assert.match(html, /nav/)
  assert.doesNotMatch(html, /mini-nav/)
})

test('mini slot content renders above the breakpoint', async () => {
  const html = await render({ floating: true, mini: true, behavior: 'desktop' }, null, null)
  assert.match(html, /mini-nav/)
  assert.doesNotMatch(html, />nav</)
})

test('the wrappers reuse the native Quasar components and keep their names', () => {
  for (const [wrapper, name] of [[QdsDrawer, 'QdsDrawer'], [QdsHeader, 'QdsHeader'], [QdsFooter, 'QdsFooter']]) {
    assert.equal(wrapper.name, name)
    assert.equal(wrapper.inheritAttrs, false)
    assert.deepEqual(Object.keys(wrapper.props), ['floating'])
    assert.equal(wrapper.props.floating.type, Boolean)
    assert.equal(wrapper.props.floating.default, undefined)
  }
  assert.ok(QDrawer && QHeader && QFooter)
})

test('an unset floating drawer follows the variant default for the mini rail', async () => {
  const mini = { mini: true, behavior: 'desktop' }
  const [shadcn, osmova, glass, win, off] = await Promise.all([
    render(mini, null, null, 'shadcn'),
    render(mini, null, null, 'default'),
    render(mini, null, null, 'glass'),
    render(mini, null, null, 'win'),
    render({ ...mini, floating: false }, null, null, 'shadcn'),
  ])

  for (const html of [shadcn, osmova, glass]) assert.match(html, /--q-drawer-width:66px/)
  assert.match(win, /--q-drawer-width:57px/)
  assert.match(off, /--q-drawer-width:57px/)
  assert.ok(classesOf(off, 'div', 'q-drawer__content').includes('qds-floating-off'))
  assert.ok(!classesOf(shadcn, 'div', 'q-drawer__content').includes('qds-floating'), 'the variant default stays CSS-driven')
})

test('a floating drawer defaults to 256px on desktop and 288px on mobile; the author width wins', async () => {
  const [desktop, mobile, authored, off] = await Promise.all([
    render({ floating: true, behavior: 'desktop' }, null, null),
    render({ floating: true, behavior: 'mobile' }, null, null),
    render({ floating: true, behavior: 'desktop', width: 300 }, null, null),
    render({ behavior: 'desktop' }, null, null),
  ])

  assert.match(desktop, /--q-drawer-width:256px/)
  assert.match(mobile, /width:288px/)
  assert.match(authored, /--q-drawer-width:300px/)
  assert.match(off, /--q-drawer-width:300px/)
})
