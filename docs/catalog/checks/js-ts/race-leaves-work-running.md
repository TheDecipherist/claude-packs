<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# race-leaves-work-running

`race-leaves-work-running`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/race-leaves-work-running.json)

Promise.race ends the wait, not the work, which goes on using its connection and may still write.

The rule it holds: [outbound-calls-have-a-limit](../../rules/js-ts/outbound-calls-have-a-limit.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
Promise\.race\(\s*\[
```

## Refused

```
await Promise.race([work(), timeout(5000)]);
```

## Passes

```
await work({ signal: AbortSignal.timeout(5000) });
```
