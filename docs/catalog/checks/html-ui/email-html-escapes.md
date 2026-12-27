<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# email-html-escapes

`email-html-escapes`, a lesson check of the `html-ui` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/html-ui/checks/email-html-escapes.json)

Mail clients render it, so one contact form submission can put a phishing link in staff mail under your own domain.

The rule it holds: [email-html-escapes](../../rules/html-ui/email-html-escapes.md).

It reads `**/email/**/*.ts`, `**/mail/**/*.ts`, `**/emails/**/*.ts`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
</?(?:p|td|div|span|strong|b|h[1-6]|li|a)\b[^>\n]*>[^<\n`]*\$\{\s*(?!esc\w*\(|encodeURIComponent)[\w.]+\s*\}
```

## Refused

```
const html = `<p><strong>Name:</strong> ${name}</p>`;
```

## Passes

```
const html = `<p><strong>Name:</strong> ${escapeHtml(name)}</p>`;
```
