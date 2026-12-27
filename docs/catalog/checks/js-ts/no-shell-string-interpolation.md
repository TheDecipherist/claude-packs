<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-shell-string-interpolation

`no-shell-string-interpolation`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/no-shell-string-interpolation.json)

A path or argument interpolated into a shell string breaks on a space and injects on a $. Pass argv arrays to spawn/execFile, never a template string to bash -c.

The rule it holds: [await-handled-at-a-boundary](../../rules/js-ts/await-handled-at-a-boundary.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`.

## The pattern

Flags ``.

```
\b(?:exec|execSync|spawn|spawnSync)\(\s*`[^`]*\$\{|\[\s*['"]-c['"]\s*,\s*`[^`]*\$\{
```

## Refused

```
command: `bash ${join(dir, hook.script)} ${TAG}`,
spawn('bash', ['-c', `git log ${ref}`]);
```

## Passes

```
command: ['bash', join(dir, hook.script), TAG],
execFile('git', ['log', ref]);
```
