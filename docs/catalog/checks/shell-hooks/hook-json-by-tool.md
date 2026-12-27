<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# hook-json-by-tool

`hook-json-by-tool`, a lesson check of the `shell-hooks` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell-hooks/checks/hook-json-by-tool.json)

printf-built JSON breaks on the first quote or backslash in a value and the consumer drops the line silently. Produce JSON with node -e or jq.

The rule it holds: [hooks-portable-anchored-quoted](../../rules/shell-hooks/hooks-portable-anchored-quoted.md).

It reads `**/*.sh`, leaving out `**/node_modules/**`.

## The pattern

Flags ``.

```
\b(?:printf|echo)\s+(?:-e\s+)?['\"]\s*\{[^'\"]*\\?\"\w+\\?\"\s*:
```

## Refused

```
printf '{"decision":"block","reason":"%s"}' "$1"
```

## Passes

```
node -e 'console.log(JSON.stringify({ decision: "block", reason: process.argv[1] }))' "$1"
```
