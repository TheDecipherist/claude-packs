<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# hook-command-anchored

`hook-command-anchored`, a lesson check of the `shell-hooks` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell-hooks/checks/hook-command-anchored.json)

A relative hook command resolves only when Claude Code starts in one directory; from a subfolder or /cd it silently never runs. Anchor on $CLAUDE_PROJECT_DIR or an absolute path.

The rule it holds: [hooks-portable-anchored-quoted](../../rules/shell-hooks/hooks-portable-anchored-quoted.md).

## The pattern

Flags ``.

```
\"command\"\s*:\s*\"(?!(?:node|bash|sh|python3?|npx)\s+\\?\"?(?:\$CLAUDE_PROJECT_DIR|\$HOME|~|/))(?!\$CLAUDE_PROJECT_DIR|/|~)
```

## Refused

```
"command": "bash packages/channel/hooks/check-signal.sh"
```

## Passes

```
"command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/check-signal.mjs\""
```
