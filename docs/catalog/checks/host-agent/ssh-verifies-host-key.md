<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ssh-verifies-host-key

`ssh-verifies-host-key`, a lesson check of the `host-agent` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/host-agent/checks/ssh-verifies-host-key.json)

An SSH connection with no host key check trusts whoever answers.

The rule it holds: [root-on-other-machines](../../rules/host-agent/root-on-other-machines.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, `**/*.go`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\.connect\(\{\s*host\b(?:(?!hostVerifier)[\s\S]){0,400}?\}\)
```

## Refused

```
conn.connect({ host, port, username, password });
```

## Passes

```
conn.connect({ host, port, username, password, hostVerifier: pinned(host) });
```
