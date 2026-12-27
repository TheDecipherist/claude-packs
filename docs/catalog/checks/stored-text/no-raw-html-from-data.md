<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-raw-html-from-data

`no-raw-html-from-data`, a lesson check of the `stored-text` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/stored-text/checks/no-raw-html-from-data.json)

HTML put on a page by hand skips the sanitize step: stored markdown can carry a script. The only HTML inserted raw is the renderer's output.

The rule it holds: [stored-text-renders-once](../../rules/stored-text/stored-text-renders-once.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.jsx`, `**/*.mjs`, `**/*.vue`, `**/*.svelte`, `**/*.html`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/stored-text.*`.

## The pattern

Flags ``.

```
dangerouslySetInnerHTML=\{\{\s*__html:(?!\s*renderStored\()|\.(?:innerHTML|outerHTML)\s*\+?=(?!\s*(?:renderStored\(|['"`]{2}))|\bv-html="(?!renderStored\()
```

## Refused

```
<div dangerouslySetInnerHTML={{ __html: row.body }} />
```

## Passes

```
<StoredText source={row.body} />
<div dangerouslySetInnerHTML={{ __html: renderStored(row.body) }} />
el.innerHTML = '';
```
