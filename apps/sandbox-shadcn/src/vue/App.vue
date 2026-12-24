<script setup lang="ts">
import { Badge } from '@/vue/components/ui/badge'
import { Button } from '@/vue/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/vue/components/ui/card'
import { Checkbox } from '@/vue/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/vue/components/ui/dialog'
import { Input } from '@/vue/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/vue/components/ui/select'
import { Switch } from '@/vue/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/vue/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/vue/components/ui/tabs'

const BUTTONS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const
const BADGES = ['default', 'secondary', 'outline', 'destructive'] as const
</script>

<template>
  <main class="flex flex-col gap-4">
    <div class="flex flex-wrap gap-2">
      <Button v-for="variant in BUTTONS" :key="variant" :variant="variant" :data-testid="`button-${variant}`">{{ variant }}</Button>
    </div>
    <div class="flex flex-wrap gap-2">
      <Badge v-for="variant in BADGES" :key="variant" :variant="variant" :data-testid="`badge-${variant}`">{{ variant }}</Badge>
    </div>
    <Input data-testid="input" aria-label="Name" placeholder="Name" />
    <Input data-testid="input-invalid" aria-label="Email" aria-invalid="true" default-value="not an email" />
    <Select>
      <SelectTrigger data-testid="select" aria-label="Fruit"><SelectValue placeholder="Pick a fruit" /></SelectTrigger>
      <SelectContent position="popper">
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="pear">Pear</SelectItem>
      </SelectContent>
    </Select>
    <div class="flex gap-4">
      <Checkbox data-testid="checkbox-off" aria-label="Off" />
      <Checkbox data-testid="checkbox-on" aria-label="On" :default-value="true" />
      <Switch data-testid="switch-off" aria-label="Off" />
      <Switch data-testid="switch-on" aria-label="On" :default-value="true" />
    </div>
    <Tabs default-value="one">
      <TabsList data-testid="tabs-list">
        <TabsTrigger value="one" data-testid="tab-active">One</TabsTrigger>
        <TabsTrigger value="two" data-testid="tab-inactive">Two</TabsTrigger>
      </TabsList>
      <TabsContent value="one">First panel</TabsContent>
      <TabsContent value="two">Second panel</TabsContent>
    </Tabs>
    <Card data-testid="card">
      <CardHeader>
        <CardTitle data-testid="card-title">Card title</CardTitle>
        <CardDescription data-testid="card-description">Card description</CardDescription>
      </CardHeader>
      <CardContent>Card content</CardContent>
      <CardFooter data-testid="card-footer">Card footer</CardFooter>
    </Card>
    <Table>
      <TableHeader>
        <TableRow><TableHead data-testid="table-head">Name</TableHead><TableHead>Total</TableHead></TableRow>
      </TableHeader>
      <TableBody>
        <TableRow data-testid="table-row"><TableCell data-testid="table-cell">First</TableCell><TableCell>1</TableCell></TableRow>
        <TableRow data-state="selected" data-testid="table-row-selected"><TableCell>Second</TableCell><TableCell>2</TableCell></TableRow>
      </TableBody>
    </Table>
    <Dialog>
      <DialogTrigger data-testid="dialog-trigger" class="self-start">Open dialog</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dialog title</DialogTitle>
          <DialogDescription>Dialog description</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  </main>
</template>
