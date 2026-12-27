<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# file-path-from-param

`file-path-from-param`, a lesson check of the `host-agent` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/host-agent/checks/file-path-from-param.json)

A path built from a parameter can leave the folder it was meant for.

The rule it holds: [root-on-other-machines](../../rules/host-agent/root-on-other-machines.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, `**/*.go`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
(?:writeFile|readFile|unlink|rm)\(\s*`/[^`\n]*\$\{(?!safe|basename)[^}]+\}
```

## Refused

```
await writeFile(`/etc/bind/zones/${zf.name}`, zf.content);
```

## Passes

```
await writeFile(join(ZONES, safeName(zf.name)), zf.content);
```
