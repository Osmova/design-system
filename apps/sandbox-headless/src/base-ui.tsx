import { Button } from '@base-ui/react/button'
import { Checkbox } from '@base-ui/react/checkbox'
import { Dialog } from '@base-ui/react/dialog'
import { Field } from '@base-ui/react/field'
import { Menu } from '@base-ui/react/menu'
import { Popover } from '@base-ui/react/popover'
import { Select } from '@base-ui/react/select'
import { Switch } from '@base-ui/react/switch'
import { Tabs } from '@base-ui/react/tabs'
import { createRoot } from 'react-dom/client'
import * as c from './classes'

const FRUITS = { apple: 'Apple', pear: 'Pear', plum: 'Plum' }

function App() {
  return (
    <main className="flex flex-col gap-ods-lg">
      <h1 className="text-ods-h4 text-ods-text-strong">Base UI</h1>

      <div className="flex flex-wrap gap-2">
        <Button className={c.BUTTON_PRIMARY} data-testid="button-primary">Save</Button>
        <Button className={c.BUTTON_OUTLINE} data-testid="button-outline">Cancel</Button>
        <Button className={c.BUTTON_PRIMARY} data-testid="button-disabled" disabled>Disabled</Button>
      </div>

      <Field.Root className={c.FIELD}>
        <Field.Label className={c.LABEL} data-testid="label">Name</Field.Label>
        <Field.Control placeholder="Your name" className={c.INPUT} data-testid="input" />
      </Field.Root>
      <Field.Root invalid className={c.FIELD}>
        <Field.Label className={c.LABEL}>Email</Field.Label>
        <Field.Control defaultValue="not an email" className={c.INPUT} data-testid="input-invalid" />
        <Field.Error match className={c.ERROR} data-testid="error">Enter a valid email address</Field.Error>
      </Field.Root>
      <Field.Root disabled className={c.FIELD}>
        <Field.Label className={c.LABEL}>Plan</Field.Label>
        <Field.Control defaultValue="Free" className={c.INPUT} data-testid="input-disabled" />
      </Field.Root>

      <Select.Root items={FRUITS} defaultValue="apple">
        <Select.Trigger aria-label="Fruit" className={c.SELECT} data-testid="select">
          <Select.Value />
          <Select.Icon aria-hidden>▾</Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner alignItemWithTrigger={false} align="start" sideOffset={4}>
            <Select.Popup className={c.LIST_POPUP} data-testid="select-popup">
              {Object.entries(FRUITS).map(([value, label]) => (
                <Select.Item key={value} value={value} disabled={value === 'plum'} className={c.LIST_ITEM}>
                  <Select.ItemText>{label}</Select.ItemText>
                  <Select.ItemIndicator aria-hidden>✓</Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>

      <div className="flex flex-wrap gap-4">
        {[['off', 'News'], ['on', 'Offers'], ['disabled', 'Alerts']].map(([state, label]) => (
          <label key={state} className={c.CHOICE}>
            <Checkbox.Root defaultChecked={state === 'on'} disabled={state === 'disabled'} className={c.CHECKBOX} data-testid={`checkbox-${state}`}>
              <Checkbox.Indicator aria-hidden>✓</Checkbox.Indicator>
            </Checkbox.Root>
            {label}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        {[['off', 'Wifi'], ['on', 'Sound'], ['disabled', 'Radio']].map(([state, label]) => (
          <label key={state} className={c.CHOICE}>
            <Switch.Root defaultChecked={state === 'on'} disabled={state === 'disabled'} className={c.SWITCH} data-testid={`switch-${state}`}>
              <Switch.Thumb className={c.SWITCH_THUMB} />
            </Switch.Root>
            {label}
          </label>
        ))}
      </div>

      <Tabs.Root defaultValue="one">
        <Tabs.List aria-label="Sections" className={c.TAB_LIST}>
          <Tabs.Tab value="one" className={c.TAB} data-testid="tab-active">One</Tabs.Tab>
          <Tabs.Tab value="two" className={c.TAB} data-testid="tab-inactive">Two</Tabs.Tab>
          <Tabs.Tab value="three" disabled className={c.TAB} data-testid="tab-disabled">Three</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="one" className={c.TAB_PANEL}>First panel</Tabs.Panel>
        <Tabs.Panel value="two" className={c.TAB_PANEL}>Second panel</Tabs.Panel>
      </Tabs.Root>

      <div className="flex flex-wrap gap-2">
        <Menu.Root>
          <Menu.Trigger className={c.BUTTON_OUTLINE} data-testid="menu">Actions</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner align="start" sideOffset={4}>
              <Menu.Popup className={c.LIST_POPUP} data-testid="menu-popup">
                <Menu.Item className={c.LIST_ITEM}>Rename</Menu.Item>
                <Menu.Item className={c.LIST_ITEM}>Duplicate</Menu.Item>
                <Menu.Item disabled className={c.LIST_ITEM}>Archive</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>

        <Popover.Root>
          <Popover.Trigger className={c.BUTTON_OUTLINE} data-testid="popover">Details</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={4}>
              <Popover.Popup aria-label="Details" className={c.POPOVER} data-testid="popover-popup">Saved two minutes ago.</Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>

        <Dialog.Root>
          <Dialog.Trigger className={c.BUTTON_PRIMARY} data-testid="dialog">Delete</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className={c.SCRIM} data-testid="scrim" />
            <Dialog.Popup className={c.DIALOG} data-testid="dialog-popup">
              <Dialog.Title className={c.DIALOG_TITLE}>Delete this file?</Dialog.Title>
              <Dialog.Description className={c.DIALOG_TEXT} data-testid="dialog-text">You cannot undo this.</Dialog.Description>
              <div className={c.DIALOG_ACTIONS}>
                <Dialog.Close className={c.BUTTON_OUTLINE} data-testid="dialog-close">Keep</Dialog.Close>
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </main>
  )
}

createRoot(document.getElementById('app')!).render(<App />)
