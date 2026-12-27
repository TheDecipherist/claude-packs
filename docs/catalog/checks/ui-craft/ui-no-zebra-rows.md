<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-zebra-rows

`ui-no-zebra-rows`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-zebra-rows.json)

Zebra rows add stripes where a 1px rule does the job.

The rule it holds: [apps-are-not-pages](../../rules/ui-craft/apps-are-not-pages.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
\b(?:even|odd):bg-|nth-child\((?:even|odd|2n)\)[^{]*\{[^}]*background
```

## Refused

```
<tr className="even:bg-gray-50" />
```

## Passes

```
<tr className="border-b" />
```
