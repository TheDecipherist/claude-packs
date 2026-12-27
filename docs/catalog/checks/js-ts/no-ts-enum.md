<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-ts-enum

`no-ts-enum`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-ts-enum.json)

A TypeScript enum emits runtime code and fights structural typing. Use a union of string literals.

The rule it holds: [unions-over-enums](../../rules/js-ts/unions-over-enums.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags `m`.

```
^\s*(?:export\s+)?(?:const\s+)?enum\s+\w+
```

## Refused

```
export enum Mode { Fast, Slow }
```

## Passes

```
export type Mode = 'fast' | 'slow';
```
