<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# gate-is-not-a-todo

`gate-is-not-a-todo`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/gate-is-not-a-todo.json)

Temporary access paths are never removed, and an AI writes the comment instead of the check because the comment passes every test.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
(?:TODO|FIXME|XXX|[Ff]or now|[Ii]n production|[Ll]ater)\b[^\n]*\b(?:auth\w*|admin|role|plan|permission|signature|ownership|access control|tenant)\b
```

## Refused

```
// for now allow any user; in production add admin role check
```

## Passes

```
// admins only: adminGuard above
```
