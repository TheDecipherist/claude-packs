<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# job-only-in-memory

`job-only-in-memory`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/job-only-in-memory.json)

The process restarts and replicates, and its memory does not: work that must finish goes on a queue.

The rule it holds: [process-lifecycle](../../rules/js-ts/process-lifecycle.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/dashboard/**`, `**/client/**`, `**/public/**`, `**/web/**`, `**/scripts/**`.

## The pattern

Flags ``.

```
\bvoid\s+(?:process|run|execute|perform|deploy|sync)\w*\(
```

## Refused

```
void processJob(job);
```

## Passes

```
await enqueue(job); // a worker claims it with findOneAndUpdate
```
