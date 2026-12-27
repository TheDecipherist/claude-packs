<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-duplicate-escape

`no-duplicate-escape`, a lesson check of the `html-ui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/html-ui/checks/no-duplicate-escape.json)

A second escapeHtml (in auth, oauth, email) is the one that misses a character. One in html.ts, imported everywhere.

The rule it holds: [server-html-escapes-everything](../../rules/html-ui/server-html-escapes-everything.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`, `**/html.*`, `**/ui/html.*`, `**/lib/html.*`.

## The pattern

Flags ``.

```
\b(?:function|const)\s+(?:escapeHtml|escapeHTML|htmlEscape|escapeAttr)\b
```

## Refused

```
function escapeHtml(s: string): string { return s.replace(/&/g, '&amp;'); }
```

## Passes

```
import { escapeHtml } from '../ui/html.js';
```
