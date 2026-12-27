<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# oauth-state-signed

`oauth-state-signed`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/oauth-state-signed.json)

OAuth state exists to stop forged callbacks, and unsigned JSON is the forgery.

The rule it holds: [credentials-handled-safely](../../rules/http-api/credentials-handled-safely.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\bstate\s*=\s*Buffer\.from\(\s*JSON\.stringify|JSON\.parse\(\s*Buffer\.from\(\s*state\b
```

## Refused

```
const state = Buffer.from(JSON.stringify({ company_id })).toString('base64url');
```

## Passes

```
const state = randomBytes(32).toString('base64url');
await saveState(hashToken(state), { company_id });
```
