<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# server-fetches-tenant-url

`server-fetches-tenant-url`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/server-fetches-tenant-url.json)

The server has network reach its users do not: a URL a user gave goes through one fetch that refuses private, link-local and metadata ranges.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/dashboard/**`, `**/client/**`, `**/public/**`, `**/web/**`.

## The pattern

Flags ``.

```
\bfetch\(\s*(?:[\w.]+\.(?:url|uri|endpoint)|webhookUrl|targetUrl|callbackUrl)\b|new\s+MongoClient\(\s*(?:decrypted|user|input)\w*|ldap\.createClient\(\s*\{\s*url:\s*config\.
```

## Refused

```
await fetch(config.url, { method: 'POST', body });
```

## Passes

```
await safeFetch(config.url, { method: 'POST', body });
```
