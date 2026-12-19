// Expected computed values per case: CSS property -> CSS expression, resolved in the page the same
// way the measured element resolves it (for example `var(--ods-button-size-md)`).
export type Expectations = Record<string, Record<string, string>>
