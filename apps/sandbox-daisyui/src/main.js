const root = document.documentElement
const VARIANTS = ['win', 'ink', 'one', 'term', 'shadcn', 'zen', 'default', 'glass']

for (const [id, attribute, values] of [['variant', 'data-ods-variant', VARIANTS], ['scheme', 'data-ods-scheme', ['light', 'dark']]]) {
  const select = document.getElementById(id)
  if (!select) continue
  select.append(...values.map((value) => new Option(value, value, false, root.getAttribute(attribute) === value)))
  select.addEventListener('change', () => root.setAttribute(attribute, select.value))
}

const portal = document.createElement('div')
portal.id = 'portal'
portal.className = 'ods-win:order-1 ods-ink:order-2 ods-one:order-3 ods-term:order-4 ods-shadcn:order-5 ods-zen:order-6 ods-default:order-7 ods-glass:order-8 ods-dark:indent-[1px] ods-light:indent-[2px] dark:tracking-[3px] bg-ods-surface-1 text-ods-text p-ods-sm rounded-ods-box'
portal.textContent = 'Portal node, mounted under body outside the app root'
document.body.append(portal)
