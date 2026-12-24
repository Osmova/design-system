import { Badge } from '@/react/components/ui/badge'
import { Button } from '@/react/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/react/components/ui/card'
import { Checkbox } from '@/react/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/react/components/ui/dialog'
import { Input } from '@/react/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/react/components/ui/select'
import { Switch } from '@/react/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/react/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/react/components/ui/tabs'

const BUTTONS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const
const BADGES = ['default', 'secondary', 'outline', 'destructive'] as const

export function App() {
  return (
    <main className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {BUTTONS.map((variant) => <Button key={variant} variant={variant} data-testid={`button-${variant}`}>{variant}</Button>)}
      </div>
      <div className="flex flex-wrap gap-2">
        {BADGES.map((variant) => <Badge key={variant} variant={variant} data-testid={`badge-${variant}`}>{variant}</Badge>)}
      </div>
      <Input data-testid="input" aria-label="Name" placeholder="Name" />
      <Input data-testid="input-invalid" aria-label="Email" aria-invalid="true" defaultValue="not an email" />
      <Select>
        <SelectTrigger data-testid="select" aria-label="Fruit"><SelectValue placeholder="Pick a fruit" /></SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="pear">Pear</SelectItem>
        </SelectContent>
      </Select>
      <div className="flex gap-4">
        <Checkbox data-testid="checkbox-off" aria-label="Off" />
        <Checkbox data-testid="checkbox-on" aria-label="On" defaultChecked />
        <Switch data-testid="switch-off" aria-label="Off" />
        <Switch data-testid="switch-on" aria-label="On" defaultChecked />
      </div>
      <Tabs defaultValue="one">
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
        <DialogTrigger data-testid="dialog-trigger" className="self-start">Open dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog title</DialogTitle>
            <DialogDescription>Dialog description</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </main>
  )
}
