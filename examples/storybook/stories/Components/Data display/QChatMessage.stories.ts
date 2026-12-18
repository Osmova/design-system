import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Data display/QChatMessage', tags: ['autodocs'], parameters: docs('A chat bubble for sent and received messages.', 'vue-components/chat') } satisfies Meta

const c = componentStories({
  tag: 'q-chat-message',
  args: { name: 'Alex', text: ['Hello there', 'How is the review going?'], stamp: '7 minutes ago', sent: false, bgColor: '', textColor: '' },
  base: { name: 'Alex', text: ['Hello there', 'How is the review going?'], stamp: '7 minutes ago' },
  states: [['received', {}], ['sent', { sent: true, name: 'Me' }], ['colored', { sent: true, bgColor: 'primary', textColor: 'white' }]],
  cell: '20rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
