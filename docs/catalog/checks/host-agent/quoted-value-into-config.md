<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# quoted-value-into-config

`quoted-value-into-config`, a lesson check of the `host-agent` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/host-agent/checks/quoted-value-into-config.json)

Every output format needs its own escaper, as HTML does: a value with a quote in it rewrites the config around it.

The rule it holds: [root-on-other-machines](../../rules/host-agent/root-on-other-machines.md).

It reads `**/*.ts`, `**/*.mjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
`[^`\n]*"\$\{(?!esc|quote|validate|sanitize|JSON)[\w.!\[\]]+\}"[^`\n]*;?`
```

## Refused

```
lines.push(`add_header ${h.name} "${h.value}" always;`);
```

## Passes

```
lines.push(`add_header ${token(h.name)} ${quoted(h.value)} always;`);
```
