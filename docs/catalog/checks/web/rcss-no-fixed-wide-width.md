<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rcss-no-fixed-wide-width

`rcss-no-fixed-wide-width`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/rcss-no-fixed-wide-width.json)

A fixed width of 500px or more is wider than a phone; the layout scrolls sideways. max-width, %, or min(800px, 100%).

The rule it holds: [styles-live-in-stylesheets](../../rules/web/styles-live-in-stylesheets.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
(?<![\w-])(?:min-)?width\s*:\s*(?:[5-9]\d{2}|\d{4,})px
```

## Refused

```
.card { width: 640px; }
```

## Passes

```
.card { max-width: 640px; width: min(640px, 100%); }
```
