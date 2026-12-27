<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# route-body-needs-schema

`route-body-needs-schema`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/route-body-needs-schema.json)

A TypeScript type on a request body is a wish; only a runtime parse makes it true, and with Mongo the difference is operator injection.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/app/api/**/route.ts`, `**/app/api/**/route.js`, `**/routes/**/*.ts`, `**/routes/**/*.js`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``, mode `needs`.

```
\bawait\s+(?:req|request)\.json\(\)|\breq\.body\b
```

## Refused

```
const body = await request.json();
const { a } = body;
```

## Passes

```
const body = Schema.parse(await request.json());
```
