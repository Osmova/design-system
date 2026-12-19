// Default skin expectations (lane NX-default). A component is pending until every one of its cases
// has an entry here; pending cases are reported, never counted as evidence.
import type { Expectations } from './types'

export const expectations: Expectations = {
  'button/primary': {
    'height': 'var(--ods-button-size-md)',
    'background-color': 'var(--ods-color-primary)',
    'color': 'var(--ods-text-on-primary)',
  },
}
