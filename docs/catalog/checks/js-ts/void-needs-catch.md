<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# void-needs-catch

`void-needs-catch`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/void-needs-catch.json)

`void start()` discards the promise; its rejection is unhandled and kills the process. `void x().catch(log)` or guarded().

The rule it holds: [await-handled-at-a-boundary](../../rules/js-ts/await-handled-at-a-boundary.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\bvoid\s+(?![\w.]+\([^;]*\.catch\s*\()[\w.]+\s*\([^;]*\)\s*;
```

## Refused

```
void loop();
void server.close();
```

## Passes

```
void loop().catch((err: unknown) => log.error({ err }, 'loop died'));
shutdown('SIGTERM', 0).catch(() => process.exit(1));
```
