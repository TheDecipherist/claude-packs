<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# secret-needs-crypto-random

`secret-needs-crypto-random`, a lesson check of the `js-ts` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/js-ts/checks/secret-needs-crypto-random.json)

`Math.random` output can be predicted from earlier output, so a key built from it is a guess, not a secret.

The rule it holds: [secrets-stay-secret](../../rules/js-ts/secrets-stay-secret.md).

, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
function\s+\w*(?:Key|Token|Code|Secret|Password|Otp|Salt|Nonce)\w*\s*\([^)]*\)[^{]*\{[^}]*?Math\.random|\b(?:key|token|code|secret|otp|password)\w*\s*(?:\+?=|:)[^\n]*Math\.random
```

## Refused

```
function generateApiKey() { let k = ''; for (let i = 0; i < 32; i++) k += c[Math.floor(Math.random() * 62)]; return k; }
```

## Passes

```
function generateApiKey() { return randomBytes(24).toString('base64url'); }
```
