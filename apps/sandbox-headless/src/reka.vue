<script setup lang="ts">
import {
  CheckboxIndicator, CheckboxRoot, DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle, DialogTrigger,
  DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger, Label, PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger,
  SelectContent, SelectIcon, SelectItem, SelectItemIndicator, SelectItemText, SelectPortal, SelectRoot, SelectTrigger, SelectValue, SelectViewport,
  SwitchRoot, SwitchThumb, TabsContent, TabsList, TabsRoot, TabsTrigger,
} from 'reka-ui'
import * as c from './classes'

const FRUITS = [['apple', 'Apple'], ['pear', 'Pear'], ['plum', 'Plum']]
const CHECKBOXES = [['off', 'News'], ['on', 'Offers'], ['disabled', 'Alerts']]
const SWITCHES = [['off', 'Wifi'], ['on', 'Sound'], ['disabled', 'Radio']]
</script>

<template>
  <main class="flex flex-col gap-ods-lg">
    <h1 class="text-ods-h4 text-ods-text-strong">Reka UI</h1>

    <div class="flex flex-wrap gap-2">
      <button type="button" :class="c.BUTTON_PRIMARY" data-testid="button-primary">Save</button>
      <button type="button" :class="c.BUTTON_OUTLINE" data-testid="button-outline">Cancel</button>
      <button type="button" :class="c.BUTTON_PRIMARY" data-testid="button-disabled" disabled>Disabled</button>
    </div>

    <div :class="c.FIELD">
      <Label for="name" :class="c.LABEL" data-testid="label">Name</Label>
      <input id="name" placeholder="Your name" :class="c.INPUT" data-testid="input" />
    </div>
    <div :class="c.FIELD">
      <Label for="email" :class="c.LABEL">Email</Label>
      <input id="email" value="not an email" aria-invalid="true" aria-describedby="email-error" :class="c.INPUT" data-testid="input-invalid" />
      <p id="email-error" :class="c.ERROR" data-testid="error">Enter a valid email address</p>
    </div>
    <div :class="c.FIELD">
      <Label for="plan" :class="c.LABEL">Plan</Label>
      <input id="plan" value="Free" disabled :class="c.INPUT" data-testid="input-disabled" />
    </div>

    <SelectRoot default-value="apple">
      <SelectTrigger aria-label="Fruit" :class="c.SELECT" data-testid="select">
        <SelectValue />
        <SelectIcon aria-hidden="true">▾</SelectIcon>
      </SelectTrigger>
      <SelectPortal>
        <SelectContent position="popper" :side-offset="4" :class="c.LIST_POPUP" data-testid="select-popup">
          <SelectViewport>
            <SelectItem v-for="[value, label] in FRUITS" :key="value" :value="value" :disabled="value === 'plum'" :class="c.LIST_ITEM">
              <SelectItemText>{{ label }}</SelectItemText>
              <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
            </SelectItem>
          </SelectViewport>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>

    <div class="flex flex-wrap gap-4">
      <label v-for="[state, label] in CHECKBOXES" :key="state" :class="c.CHOICE">
        <CheckboxRoot :default-value="state === 'on'" :disabled="state === 'disabled'" :class="c.CHECKBOX" :data-testid="`checkbox-${state}`">
          <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
        </CheckboxRoot>
        {{ label }}
      </label>
    </div>
    <div class="flex flex-wrap gap-4">
      <label v-for="[state, label] in SWITCHES" :key="state" :class="c.CHOICE">
        <SwitchRoot :default-value="state === 'on'" :disabled="state === 'disabled'" :class="c.SWITCH" :data-testid="`switch-${state}`">
          <SwitchThumb :class="c.SWITCH_THUMB" />
        </SwitchRoot>
        {{ label }}
      </label>
    </div>

    <TabsRoot default-value="one">
      <TabsList aria-label="Sections" :class="c.TAB_LIST">
        <TabsTrigger value="one" :class="c.TAB" data-testid="tab-active">One</TabsTrigger>
        <TabsTrigger value="two" :class="c.TAB" data-testid="tab-inactive">Two</TabsTrigger>
        <TabsTrigger value="three" disabled :class="c.TAB" data-testid="tab-disabled">Three</TabsTrigger>
      </TabsList>
      <TabsContent value="one" :class="c.TAB_PANEL">First panel</TabsContent>
      <TabsContent value="two" :class="c.TAB_PANEL">Second panel</TabsContent>
    </TabsRoot>

    <div class="flex flex-wrap gap-2">
      <DropdownMenuRoot>
        <DropdownMenuTrigger :class="c.BUTTON_OUTLINE" data-testid="menu">Actions</DropdownMenuTrigger>
        <DropdownMenuPortal>
          <DropdownMenuContent align="start" :side-offset="4" :class="c.LIST_POPUP" data-testid="menu-popup">
            <DropdownMenuItem :class="c.LIST_ITEM">Rename</DropdownMenuItem>
            <DropdownMenuItem :class="c.LIST_ITEM">Duplicate</DropdownMenuItem>
            <DropdownMenuItem disabled :class="c.LIST_ITEM">Archive</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenuRoot>

      <PopoverRoot>
        <PopoverTrigger :class="c.BUTTON_OUTLINE" data-testid="popover">Details</PopoverTrigger>
        <PopoverPortal>
          <PopoverContent aria-label="Details" :side-offset="4" :class="c.POPOVER" data-testid="popover-popup">Saved two minutes ago.</PopoverContent>
        </PopoverPortal>
      </PopoverRoot>

      <DialogRoot>
        <DialogTrigger :class="c.BUTTON_PRIMARY" data-testid="dialog">Delete</DialogTrigger>
        <DialogPortal>
          <DialogOverlay :class="c.SCRIM" data-testid="scrim" />
          <DialogContent :class="c.DIALOG" data-testid="dialog-popup">
            <DialogTitle :class="c.DIALOG_TITLE">Delete this file?</DialogTitle>
            <DialogDescription :class="c.DIALOG_TEXT" data-testid="dialog-text">You cannot undo this.</DialogDescription>
            <div :class="c.DIALOG_ACTIONS">
              <DialogClose :class="c.BUTTON_OUTLINE" data-testid="dialog-close">Keep</DialogClose>
            </div>
          </DialogContent>
        </DialogPortal>
      </DialogRoot>
    </div>
  </main>
</template>
