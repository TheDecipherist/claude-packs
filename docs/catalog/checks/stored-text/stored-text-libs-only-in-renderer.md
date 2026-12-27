<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# stored-text-libs-only-in-renderer

`stored-text-libs-only-in-renderer`, a lesson check of the `stored-text` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/stored-text/checks/stored-text-libs-only-in-renderer.json)

A second place that parses markdown or highlights code is a second place that forgets to sanitize, and pages start to differ. These libraries are imported only in stored-text.*.

The rule it holds: [stored-text-renders-once](../../rules/stored-text/stored-text-renders-once.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.jsx`, `**/*.mjs`, `**/*.vue`, `**/*.svelte`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/stored-text.*`, `**/scripts/**`.

## The pattern

Flags ``.

```
(?:\bfrom\s+|\bimport\s+|\brequire\(\s*|\bimport\(\s*)['"](?:marked|markdown-it|micromark|react-markdown|remark[\w-]*|rehype[\w-]*|shiki|highlight\.js|prismjs|dompurify|isomorphic-dompurify|sanitize-html)(?:/[^'"]*)?['"]
```

## Refused

```
import { marked } from 'marked';
const html = marked.parse(row.body);
```

## Passes

```
import { renderStored } from '../lib/stored-text.js';
const html = renderStored(row.body);
```
