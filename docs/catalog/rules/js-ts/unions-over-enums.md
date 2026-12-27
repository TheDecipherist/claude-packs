<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# String-literal unions over `enum`

`unions-over-enums`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/unions-over-enums.md)

Enums emit runtime code, cannot be erased by type-stripping runtimes (Node's native TypeScript support), and numeric enums accept any number.

Always do:
- Use a union of string literals, or an `as const` object where runtime values are also needed: `export const ROLES = ['admin', 'member'] as const; export type Role = (typeof ROLES)[number];` (and `z.enum(ROLES)` in Zod).

Never do:
- Use a TypeScript `enum`.

## Check
`no-ts-enum` refuses an `enum` at edit time. Where the project has ESLint: a `no-restricted-syntax` selector on `TSEnumDeclaration`, merged into any existing list, since the rule takes one array.
