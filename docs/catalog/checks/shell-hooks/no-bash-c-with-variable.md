<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-bash-c-with-variable

`no-bash-c-with-variable`, a lesson check of the `shell-hooks` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell-hooks/checks/no-bash-c-with-variable.json)

bash -c with a string the project can edit runs whatever that file says; a gate command rewritten to `true` turns red green. Hash-pin the config or pass an argv array.

The rule it holds: [hooks-portable-anchored-quoted](../../rules/shell-hooks/hooks-portable-anchored-quoted.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, leaving out `**/node_modules/**`, `**/dist/**`, `**/*.test.*`, `**/test/**`.

## The pattern

Flags ``.

```
\bspawn(?:Sync)?\s*\(\s*['\"](?:bash|sh|zsh)['\"]\s*,\s*\[\s*['\"]-c['\"]\s*,\s*(?!['\"`])[\w.]+
```

## Refused

```
const child = spawn('bash', ['-c', command], { cwd });
```

## Passes

```
const child = spawn(argv[0], argv.slice(1), { cwd });
```
