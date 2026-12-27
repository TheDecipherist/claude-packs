<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# one-time-code-compared-raw

`one-time-code-compared-raw`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/one-time-code-compared-raw.json)

A one-time code is stored hashed and compared in constant time.

The rule it holds: [credentials-handled-safely](../../rules/http-api/credentials-handled-safely.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\.\w*(?:_code|_otp)\s*!==?\s*(?:code|otp|input\.\w+|req\.body\.\w+)\b
```

## Refused

```
if (user.reset_code !== code) return deny();
```

## Passes

```
if (!safeEqual(hash(code), user.reset_code_hash)) return deny();
```
