<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# stored-text-renderer-complete

`stored-text-renderer-complete`, a lesson check of the `stored-text` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/stored-text/checks/stored-text-renderer-complete.json)

The renderer is the one place stored text is made safe and readable, so it does all four jobs: line endings, markdown, highlighted code, sanitizing. One missing means every page shows raw symbols, a grey code block, stray characters or a script.

The rule it holds: [stored-text-renders-once](../../rules/stored-text/stored-text-renders-once.md).

, leaving out `**/*.test.*`, `**/*.spec.*`.

## The pattern

Flags ``, mode `needs`.

```
\bexport\b
```

## Refused

```
import { marked } from 'marked';
export const renderStored = (text: string) => marked.parse(text);
```

## Passes

```
import { marked } from 'marked';
import { codeToHtml } from 'shiki';
import sanitizeHtml from 'sanitize-html';
export const renderStored = (text: string) => sanitizeHtml(marked.parse(text.replace(/\r\n?/g, '\n')));
```
