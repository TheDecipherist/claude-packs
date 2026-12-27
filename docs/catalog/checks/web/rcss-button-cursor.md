<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rcss-button-cursor

`rcss-button-cursor`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/rcss-button-cursor.json)

Buttons do not get cursor: pointer from the browser; the base stylesheet must set it on button, [role=button], [role=link] and [onclick], plus button:disabled { cursor: not-allowed }.

The rule it holds: [styles-live-in-stylesheets](../../rules/web/styles-live-in-stylesheets.md).

It reads `**/globals.css`, `**/global.css`, `**/base.css`, `**/app.css`, `**/index.css`, `**/main.css`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``, mode `needs`.

```
(?:^|[\s,{])(?:html|body|:root)\s*\{
```

## Refused

```
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; }
```

## Passes

```
html { -webkit-text-size-adjust: 100%; }
button, [role="button"], [role="link"], [onclick] { cursor: pointer; }
button:disabled { cursor: not-allowed; }
```
