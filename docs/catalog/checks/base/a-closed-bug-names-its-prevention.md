<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# a-closed-bug-names-its-prevention

`a-closed-bug-names-its-prevention`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/a-closed-bug-names-its-prevention.json)

A bug closed with a cause and a fix and no word on what prevents it comes back in the next project, and the index of past bugs cannot say the kit already holds the fix (KWB-448).

The rule it holds: [a-closed-bug-names-its-prevention](../../rules/base/a-closed-bug-names-its-prevention.md).

It reads `**/bugs.md`, `**/workflow-bugs.md`, leaving out `**/node_modules/**`, `**/.claude/worktrees/**`.

## The pattern

Flags `im`.

```
^(?=(?:\||[-*]\s|#{2,4}\s))(?=[^\n]*(?:\[(?:closed|fixed)\b|\*\*Fixed\*\*))(?![^\n]*\bprevention:\s*(?:kit|project|none)\b)[^\n]+$
```

## Refused

```
| KF-9 | 2026-12-19 | A hook refused a harmless write [closed 2026-12-19: the pattern now reads code only] | hooks/x |
```

## Passes

```
| KF-9 | 2026-12-19 | A hook refused a harmless write [closed 2026-12-19: the pattern now reads code only] Prevention: kit: lesson-checks @ ab12cd34 | hooks/x |
```
