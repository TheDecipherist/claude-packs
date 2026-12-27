<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# hook-command-no-pipe

`hook-command-no-pipe`, a lesson check of the `hook-proof` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/hook-proof/checks/hook-command-no-pipe.json)

A piped command exits with the pipe's last command, so a hook's exit 2 is lost.

The rule it holds: [a-refusal-is-exit-2](../../rules/hook-proof/a-refusal-is-exit-2.md).

, leaving out `**/node_modules/**`, `**/*.test.*`.

## The pattern

Flags ``.

```
"command":\s*"[^"\n]*\.(?:mjs|py|sh|js)[^"\n]*\s\|\s
```

## Refused

```
{ "command": "node .claude/hooks/guard.mjs | tee /tmp/log" }
```

## Passes

```
{ "command": "node .claude/hooks/guard.mjs" }
```
