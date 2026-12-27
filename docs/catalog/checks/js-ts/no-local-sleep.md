<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-local-sleep

`no-local-sleep`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-local-sleep.json)

Five hand-rolled sleep() helpers in one package. node:timers/promises exports setTimeout(ms, value, { signal }) which also cancels.

The rule it holds: [ts-source-stays-plain](../../rules/js-ts/ts-source-stays-plain.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*_test.*`.

## The pattern

Flags ``.

```
new\s+Promise\s*(?:<[^>]*>)?\s*\(\s*\(?\s*(\w+)\s*\)?\s*=>\s*(?:global)?setTimeout\s*\(\s*\1\b
```

## Refused

```
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
```

## Passes

```
import { setTimeout as sleep } from 'node:timers/promises';
await sleep(500, undefined, { signal });
```
