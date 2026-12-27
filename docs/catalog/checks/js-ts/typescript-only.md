<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# typescript-only

`typescript-only`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/typescript-only.json)

A project that holds typescript and the language server is read through types. A new .js, .mjs or .cjs source file is code the types do not reach. Write .ts, .mts or .cts. Files a tool requires in JavaScript (*.config.js, .eslintrc.cjs) are left out.

The rule it holds: [typescript-only](../../rules/js-ts/typescript-only.md).

It reads `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.config.js`, `**/*.config.mjs`, `**/*.config.cjs`, `**/.*rc.js`, `**/.*rc.mjs`, `**/.*rc.cjs`, `**/.pnp.cjs`, `**/.yarn/**`, `**/public/**`, `**/vendor/**`, `**/*.d.js`, `**/*.d.mjs`, `**/*.d.cjs`.

## The pattern

Flags ``.

```
^\s*\S
```

## Refused

```
export const answer = 42;
```

## Passes

```
// only a note: no code in this file
```
