import { Checkbox, Dialog, DropdownMenu, Label, Popover, Select, Switch, Tabs } from 'radix-ui'
import { createRoot } from 'react-dom/client'
import * as c from './classes'

const FRUITS = [['apple', 'Apple'], ['pear', 'Pear'], ['plum', 'Plum']]

function App() {
  return (
    <main className="flex flex-col gap-ods-lg">
      <h1 className="text-ods-h4 text-ods-text-strong">Radix</h1>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={c.BUTTON_PRIMARY} data-testid="button-primary">Save</button>
        <button type="button" className={c.BUTTON_OUTLINE} data-testid="button-outline">Cancel</button>
        <button type="button" className={c.BUTTON_PRIMARY} data-testid="button-disabled" disabled>Disabled</button>
      </div>

      <div className={c.FIELD}>
        <Label.Root htmlFor="name" className={c.LABEL} data-testid="label">Name</Label.Root>
        <input id="name" placeholder="Your name" className={c.INPUT} data-testid="input" />
      </div>
      <div className={c.FIELD}>
        <Label.Root htmlFor="email" className={c.LABEL}>Email</Label.Root>
        <input id="email" defaultValue="not an email" aria-invalid="true" aria-describedby="email-error" className={c.INPUT} data-testid="input-invalid" />
        <p id="email-error" className={c.ERROR} data-testid="error">Enter a valid email address</p>
      </div>
      <div className={c.FIELD}>
        <Label.Root htmlFor="plan" className={c.LABEL}>Plan</Label.Root>
        <input id="plan" defaultValue="Free" disabled className={c.INPUT} data-testid="input-disabled" />
      </div>

      <Select.Root defaultValue="apple">
        <Select.Trigger aria-label="Fruit" className={c.SELECT} data-testid="select">
          <Select.Value />
          <Select.Icon aria-hidden>▾</Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content position="popper" sideOffset={4} className={c.LIST_POPUP} data-testid="select-popup">
            <Select.Viewport>
              {FRUITS.map(([value, label]) => (
                <Select.Item key={value} value={value} disabled={value === 'plum'} className={c.LIST_ITEM}>
                  <Select.ItemText>{label}</Select.ItemText>
                  <Select.ItemIndicator aria-hidden>✓</Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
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
          <Tabs.Trigger value="one" className={c.TAB} data-testid="tab-active">One</Tabs.Trigger>
          <Tabs.Trigger value="two" className={c.TAB} data-testid="tab-inactive">Two</Tabs.Trigger>
          <Tabs.Trigger value="three" disabled className={c.TAB} data-testid="tab-disabled">Three</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="one" className={c.TAB_PANEL}>First panel</Tabs.Content>
        <Tabs.Content value="two" className={c.TAB_PANEL}>Second panel</Tabs.Content>
      </Tabs.Root>

      <div className="flex flex-wrap gap-2">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger className={c.BUTTON_OUTLINE} data-testid="menu">Actions</DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="start" sideOffset={4} className={c.LIST_POPUP} data-testid="menu-popup">
              <DropdownMenu.Item className={c.LIST_ITEM}>Rename</DropdownMenu.Item>
              <DropdownMenu.Item className={c.LIST_ITEM}>Duplicate</DropdownMenu.Item>
              <DropdownMenu.Item disabled className={c.LIST_ITEM}>Archive</DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <Popover.Root>
          <Popover.Trigger className={c.BUTTON_OUTLINE} data-testid="popover">Details</Popover.Trigger>
          <Popover.Portal>
            <Popover.Content aria-label="Details" sideOffset={4} className={c.POPOVER} data-testid="popover-popup">Saved two minutes ago.</Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        <Dialog.Root>
          <Dialog.Trigger className={c.BUTTON_PRIMARY} data-testid="dialog">Delete</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className={c.SCRIM} data-testid="scrim" />
            <Dialog.Content className={c.DIALOG} data-testid="dialog-popup">
              <Dialog.Title className={c.DIALOG_TITLE}>Delete this file?</Dialog.Title>
              <Dialog.Description className={c.DIALOG_TEXT} data-testid="dialog-text">You cannot undo this.</Dialog.Description>
              <div className={c.DIALOG_ACTIONS}>
                <Dialog.Close className={c.BUTTON_OUTLINE} data-testid="dialog-close">Keep</Dialog.Close>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </main>
  )
}

createRoot(document.getElementById('app')!).render(<App />)
