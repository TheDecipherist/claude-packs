<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# encrypted-name-plaintext-value

`encrypted-name-plaintext-value`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/encrypted-name-plaintext-value.json)

A field named encrypted that holds plain text tells every reader it is safe.

The rule it holds: [credentials-handled-safely](../../rules/http-api/credentials-handled-safely.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
['"]?[\w.]*_encrypted['"]?\s*:\s*(?!encrypt\b|await\s+encrypt\b)[a-z]\w*\.
```

## Refused

```
'config.access_token_encrypted': tokens.access_token,
```

## Passes

```
'config.access_token_encrypted': encrypt(tokens.access_token, key),
```
