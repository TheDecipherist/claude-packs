<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-template-from-stored-text

`no-template-from-stored-text`, a lesson check of the `dynamic-data` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/dynamic-data/checks/no-template-from-stored-text.json)

A template engine fed from stored text makes template edit rights equal code execution. Render against a declared context, with no code in the template.

The rule it holds: [every-dynamic-surface-has-a-boundary](../../rules/dynamic-data/every-dynamic-surface-has-a-boundary.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\b(?:_\.template|ejs\.render|ejs\.compile|Handlebars\.compile|nunjucks\.renderString|pug\.render|pug\.compile)\(\s*(?!['\"`])
```

## Refused

```
const html = _.template(doc.body)(context);
```

## Passes

```
const html = renderBlocks(doc.blocks, context);
const tpl = _.template('<b>fixed</b>');
```
