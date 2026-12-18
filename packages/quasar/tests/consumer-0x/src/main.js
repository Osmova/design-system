import 'quasar/dist/quasar.css'
import '@osmova/quasar-design-system/css'
import '@osmova/quasar-design-system/fonts/inter.css'
import './app.scss'
import './full.scss'
import { createApp, h } from 'vue'
import { Quasar, QBtn } from 'quasar'
import { configureDesignSystem, qdsIconSet, QDS_TOKENS } from '@osmova/quasar-design-system'

const app = createApp({
  render: () => h('div', { class: 'brand' }, [h(QBtn, { color: 'primary', label: `${QDS_TOKENS.length} tokens` })]),
})
app.use(Quasar, { iconSet: qdsIconSet })
configureDesignSystem(app, { mode: 'system', variant: 'shadcn', shadcnBaseColor: 'zinc' })
app.mount('#app')
