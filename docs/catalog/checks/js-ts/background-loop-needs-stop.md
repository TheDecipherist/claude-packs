<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# background-loop-needs-stop

`background-loop-needs-stop`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/background-loop-needs-stop.json)

A for(;;)/while(true) loop with no stop handle can never be shut down: tests cannot end it and shutdown cannot drain it. Take an AbortSignal and return a stop function.

The rule it holds: [process-lifecycle](../../rules/js-ts/process-lifecycle.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``, mode `needs`.

```
\bfor\s*\(\s*;\s*;\s*\)|\bwhile\s*\(\s*true\s*\)
```

## Refused

```
export function startHoldReleaser() {
  void (async () => { for (;;) { await tick(); await sleep(2000); } })();
}
```

## Passes

```
export function startHoldReleaser(signal: AbortSignal) {
  for (;;) { if (signal.aborted) return; await tick(); await sleep(2000, undefined, { signal }); }
}
```
