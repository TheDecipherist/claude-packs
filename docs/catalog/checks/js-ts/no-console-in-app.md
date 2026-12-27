<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-console-in-app

`no-console-in-app`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-console-in-app.json)

console.* in application code is unstructured, unlevelled and unredacted; it bypasses the logger (pino in Fastify). CLIs and scripts under bin/, scripts/ or tools/ may print.

The rule it holds: [no-console](../../rules/js-ts/no-console.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/*.test.*`, `**/*.spec.*`, `**/tests/**`, `**/test/**`, `**/*.config.*`, `.claude/**`, `**/.claude/**`, `**/bin/**`, `**/scripts/**`, `**/tools/**`, `**/cli.*`, `**/cli/**`.

## The pattern

Flags ``.

```
\bconsole\s*\.\s*(log|info|warn|error|debug|trace)\s*\(
```

## Refused

```
console.log('user created', user.id);
```

## Passes

```
request.log.info({ userId: user.id }, 'user created');
// console.log('in a comment is fine')
```
