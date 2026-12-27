<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ui-no-eyebrow

`ui-no-eyebrow`, a lesson check of the `ui-craft` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ui-craft/checks/ui-no-eyebrow.json)

A tiny tracked uppercase label above a heading is the template's signature. Put it in the heading, or drop it.

The rule it holds: [no-generated-look](../../rules/ui-craft/no-generated-look.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``.

```
uppercase[^"'\n]*tracking-[^>\n]*>[^<\n]*</\w+>\s*<h[1-3]\b
```

## Refused

```
<p className="text-xs uppercase tracking-widest">Docs</p>
<h2>Title</h2>
```

## Passes

```
<h2 className="text-2xl">What it does</h2>
```
