<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# secret-not-in-web-storage

`secret-not-in-web-storage`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/secret-not-in-web-storage.json)

The key that makes the privacy claim true should not be readable by every third-party script on the page.

The rule it holds: [secrets-not-in-the-browser](../../rules/web/secrets-not-in-the-browser.md).

It reads `**/*.tsx`, `**/*.jsx`, `**/client/**/*.ts`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
(?:local|session)Storage\.setItem\([^,\n]+,\s*\w*(?:[kK]ey(?:Input)?|[tT]oken|[sS]ecret|[pP]assword)\w*\s*\)
```

## Refused

```
localStorage.setItem(STORAGE_KEY, keyInput);
```

## Passes

```
localStorage.setItem(THEME_KEY, theme);
```
