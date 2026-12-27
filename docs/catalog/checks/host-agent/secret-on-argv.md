<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# secret-on-argv

`secret-on-argv`, a lesson check of the `host-agent` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/host-agent/checks/secret-on-argv.json)

A command line is visible to everyone on the box.

The rule it holds: [root-on-other-machines](../../rules/host-agent/root-on-other-machines.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, `**/*.go`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags `i`.

```
['"]-p['"]\s*,\s*\w*(?:pass|pwd)\w*|--password[= ]\$|\bpwd:\s*\\?"\$\{|PASSWORD '\$\{|--api-key\s+'?\$\{
```

## Refused

```
await exec(id, ['mongosh', '-u', 'admin', '-p', adminPass]);
```

## Passes

```
await exec(id, ['mongosh', '--file', '/run/secrets/init.js']);
```
