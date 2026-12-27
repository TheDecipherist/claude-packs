<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# stored-text-through-renderer

`stored-text-through-renderer`, a lesson check of the `stored-text` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/stored-text/checks/stored-text-through-renderer.json)

A stored document put straight into markup shows its markdown as symbols, its code as one grey block and its \r as stray characters. It goes through the renderer. A field that truly is plain gets a `plain text:` comment on its line.

The rule it holds: [stored-text-renders-once](../../rules/stored-text/stored-text-renders-once.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/stored-text.*`.

## The pattern

Flags `m`.

```
^(?![^\n]*plain text:)[^\n]*(?:>\s*\{\s*[\w$.?]*(?:\?\.|\.)(?:content|body|markdown|transcript|prompt|reply|output|summary)\s*\}|\$\{\s*(?:(?:esc\w*|escapeHtml)\(\s*)?[\w$.?]*(?<!\breq)(?<!\brequest)(?:\?\.|\.)(?:content|body|markdown|transcript|prompt|reply|output|summary)\b[^}\n]*\})
```

## Refused

```
<p>{row.body}</p>
const h = `<li>${esc(row.note ?? row.tool)}</li>`;
```

## Passes

```
<StoredText source={row.body} />
const page = html`<div>${raw(renderStored(row.body))}</div>`;
<td>{row.title}</td>
<td>{row.content}</td> {/* plain text: a short label from an enum */}
const u = `${req.body}`;
```
