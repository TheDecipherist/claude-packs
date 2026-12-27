<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# debug-route-not-shipped

`debug-route-not-shipped`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/debug-route-not-shipped.json)

Temporary access paths are never removed, and an AI writes the comment instead of the check because the comment passes every test.

The rule it holds: [routes-scope-to-the-caller](../../rules/http-api/routes-scope-to-the-caller.md).

It reads `**/app/api/**/debug/route.ts`, `**/app/api/**/test/route.ts`, `**/app/api/**/*-test/route.ts`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
export\s+async\s+function\s+(?:GET|POST|PUT|PATCH|DELETE)\b
```

## Refused

```
export async function GET() {}
```

## Passes

```
const x = 1;
```
