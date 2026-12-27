<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# system-file-written-in-place

`system-file-written-in-place`, a lesson check of the `host-agent` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/host-agent/checks/system-file-written-in-place.json)

A crash between two steps must not leave things worse than before: write a temp file, validate, rename.

The rule it holds: [root-on-other-machines](../../rules/host-agent/root-on-other-machines.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, `**/*.go`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
(?:writeFile|writeFileSync)\(\s*[`'"]/etc/|os\.WriteFile\(\s*(?:"/etc/|filepath\.Join\("/etc/)
```

## Refused

```
await writeFile('/etc/bind/named.conf', conf, 'utf-8');
```

## Passes

```
await writeFile(tmp, conf);
await rename(tmp, '/etc/bind/named.conf');
```
