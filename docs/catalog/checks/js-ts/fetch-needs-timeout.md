<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# fetch-needs-timeout

`fetch-needs-timeout`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/fetch-needs-timeout.json)

One hung customer endpoint then holds a worker slot forever, and the outage looks like your bug.

The rule it holds: [outbound-calls-have-a-limit](../../rules/js-ts/outbound-calls-have-a-limit.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/*.tsx`, `**/*.jsx`, `**/dashboard/**`, `**/client/**`, `**/public/**`, `**/scripts/**`.

## The pattern

Flags ``.

```
\bfetch\((?![\s\S]{0,500}?\bsignal\b)
```

## Refused

```
await fetch(url, { method: 'POST' });
```

## Passes

```
await fetch(url, { signal: AbortSignal.timeout(5000) });
```
