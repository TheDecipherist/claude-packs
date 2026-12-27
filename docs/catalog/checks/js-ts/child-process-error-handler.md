<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# child-process-error-handler

`child-process-error-handler`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/child-process-error-handler.json)

A spawned child with a 'close' handler but no 'error' handler: when the binary cannot start, Node emits 'error' with no listener (crash) and the wrapping promise never resolves.

The rule it holds: [await-handled-at-a-boundary](../../rules/js-ts/await-handled-at-a-boundary.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``, mode `needs`.

```
(?:(?<![\w.])|(?<=child_process\.)|(?<=\bcp\.))(?:spawn|fork)\s*\(
```

## Refused

```
const child = spawn('bash', ['-c', command]);
child.on('close', (code) => resolve(code));
```

## Passes

```
const child = spawn('bash', ['-c', command]);
child.on('error', reject);
child.on('close', (code) => resolve(code));
const m = re.exec(line);
```
