<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# csp-not-switched-off

`csp-not-switched-off`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/csp-not-switched-off.json)

A Content Security Policy is what stops injected script from running. Switched off, one XSS bug is the whole site.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bcontentSecurityPolicy\s*:\s*false\b
```

## Refused

```
app.use(helmet({ contentSecurityPolicy: false }));
```

## Passes

```
app.use(helmet({ contentSecurityPolicy: { directives: POLICY } }));
```
