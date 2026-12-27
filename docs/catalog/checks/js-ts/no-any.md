<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-any

`no-any`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-any.json)

`any` switches the type checker off for everything it touches; use `unknown` and narrow (Zod, instanceof, a type guard), or a generic.

The rule it holds: [no-any](../../rules/js-ts/no-any.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/*.test.*`, `**/*.spec.*`, `**/tests/**`, `**/test/**`, `**/*.config.*`, `.claude/**`, `**/.claude/**`, `**/*.d.ts`.

## The pattern

Flags ``.

```
(:\s*any\b|\bas\s+any\b|<any>|\bany\[\]|Array<any>|Record<[^>]*,\s*any>)
```

## Refused

```
function handle(body: any) { return body.x as any; }
```

## Passes

```
function handle(body: unknown) { const b = BodySchema.parse(body); return b.x; }
const company = 'any company'; // any in prose
```
