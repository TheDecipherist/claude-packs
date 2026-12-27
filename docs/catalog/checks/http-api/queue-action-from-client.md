<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# queue-action-from-client

`queue-action-from-client`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/queue-action-from-client.json)

The guard belongs on the action, not the route that reaches it: a generic endpoint that takes the action from the body reaches every privileged one.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\baction:\s*(?:input|body|req\.body)\.action\b
```

## Refused

```
const doc = { action: input.action, params: input.params };
```

## Passes

```
const doc = { action: ALLOWED[input.action].name, params: parsed };
```
