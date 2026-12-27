<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rcss-no-100vw

`rcss-no-100vw`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/rcss-no-100vw.json)

100vw includes the scrollbar, so a 100vw box overflows sideways on every desktop browser. width: 100%.

The rule it holds: [styles-live-in-stylesheets](../../rules/web/styles-live-in-stylesheets.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
\b100vw\b
```

## Refused

```
.hero { width: 100vw; }
```

## Passes

```
.hero { width: 100%; }
```
