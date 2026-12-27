<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# user-url-through-safe-fetch

`user-url-through-safe-fetch`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/user-url-through-safe-fetch.json)

Letting a customer choose where your server sends a request gives them a reach into your private network and metadata endpoints.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/*.ts`, `**/*.tsx`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bfetch\(\s*(?:channel|webhook|hook|alert|req|request|body|input|payload)\.\w*(?:[uU]rl|URL)\b
```

## Refused

```
await fetch(channel.webhookUrl, opts);
```

## Passes

```
await safeFetch(channel.webhookUrl, opts);
```
