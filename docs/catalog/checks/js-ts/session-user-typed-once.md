<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# session-user-typed-once

`session-user-typed-once`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/session-user-typed-once.json)

A cast at each use means a renamed field compiles everywhere and fails at run time, in a security check.

The rule it holds: [types-once-at-the-edge](../../rules/js-ts/types-once-at-the-edge.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\(\s*session\??\.user\s+as\s
```

## Refused

```
const role = (session.user as { role?: string }).role;
```

## Passes

```
const role = session.user.role;
```
